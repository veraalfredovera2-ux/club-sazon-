import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, TextInput, ScrollView, Image, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { styles, DORADO, ROJO, FONDO, TARJETA, BORDE } from './estilos';
import {
  categorias, obtenerCatalogo, obtenerPromociones, obtenerRecompensas,
  obtenerConfigPagos, guardarConfigPagos, guardarPlatoAdmin, eliminarPlatoAdmin,
  guardarPromoAdmin, eliminarPromoAdmin, guardarRecompensaAdmin, eliminarRecompensaAdmin,
  cambiarEstadoPedido, eliminarPedidoAdmin, subirImagenStorage,
  obtenerMotorizados, crearMotorizadoAdmin, actualizarHorarioMotorizado,
  obtenerClientesAdmin, cambiarClaveUsuarioAdmin, eliminarUsuarioAdmin,
  recargarPuntosClienteAdmin, eliminarHistorialClienteAdmin, liquidarCajaRiderAdmin, SUPABASE_URL, SUPABASE_KEY, cargarSucursales, crearSucursalAdmin, eliminarSucursalAdmin, asignarSucursalUsuarioAdmin
} from './servicios';
import { seleccionarImagenGaleria } from './avisos';
import * as PushMod from './push';

function IconoAdminGrid({ tipo }) {
  const mapaIconos = {
    pedidos: 'receipt-outline',
    platos: 'restaurant-outline',
    promos: 'flame-outline',
    ofertas: 'pricetag-outline',
    novedades: 'sparkles-outline',
    puntos: 'gift-outline',
    riders: 'bicycle-outline',
    clientes: 'people-outline',
    pagos: 'card-outline',
    config: 'settings-outline',
      sucursales: 'storefront-outline',
    historial: 'stats-chart-outline',
    salir: 'log-out-outline'
  };
    return <Ionicons name={mapaIconos[tipo] || 'apps-outline'} size={24} color={ROJO} />;
}

export function VistaAdmin({ pedidos, recargar, cerrarSesion }) {
  const [sec, setSec] = useState('inicio');
  const [catalogo, setCatalogo] = useState([]);
  const [promos, setPromos] = useState([]);
  const [recompensas, setRecompensas] = useState([]);
  const [canjesAdmin, setCanjesAdmin] = useState([]);
  const [subTabPremios, setSubTabPremios] = useState('canjes');
  const [periodoCanje, setPeriodoCanje] = useState('hoy');
  const [periodoVenta, setPeriodoVenta] = useState('hoy');
  const [periodoPedido, setPeriodoPedido] = useState('activos');
  const [riders, setRiders] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [busqCli, setBusqCli] = useState('');
  const [clavesNuevas, setClavesNuevas] = useState({});
  const [horariosEdit, setHorariosEdit] = useState({});
  const [pagoCalculadoRider, setPagoCalculadoRider] = useState({});
  const [sucursalesAdmin, setSucursalesAdmin] = useState([]);
const [nuevaSucursal, setNuevaSucursal] = useState({ nombre: '', direccion: '', telefono_whatsapp: '', yape: '', plin: '' });
  const [mostrarFormSucursal, setMostrarFormSucursal] = useState(false);
const [sucursalDetalle, setSucursalDetalle] = useState(null);
const [vistaCartera, setVistaCartera] = useState('resumen');
  const [nuevoRider, setNuevoRider] = useState({ nombre_completo: '', telefono: '', password: '', direccion_predeterminada: 'Lun a Dom: 12:00 pm - 10:00 pm' });
  const [filtroTransSuc, setFiltroTransSuc] = useState('todos');
  const [nuevaCatTexto, setNuevaCatTexto] = useState('');
  const [cfg, setCfg] = useState({
    titularLimpio: 'Club Sazón', qr_yape: '', qr_plin: '',
    local_lat: '-12.069706', local_lng: '-77.033827',
    tarifa_base: '4.00', tarifa_km: '1.50', local_cerrado: false,
    puntos_rider: '10', hora_apertura: '12:00 PM', hora_cierre: '11:00 PM',
    turno_dia_apertura: '06:00 AM', turno_dia_cierre: '12:00 PM',
    turno_noche_apertura: '07:00 PM', turno_noche_cierre: '12:00 AM',
    categorias_lista: categorias.filter(c => c !== 'Todas')
  });
  const [editProd, setEditProd] = useState(null);
  const [editPromo, setEditPromo] = useState(null);
  const [editRec, setEditRec] = useState(null);
  const [subiendoImg, setSubiendoImg] = useState(false);
  const [imgPreview, setImgPreview] = useState(null);
  const [modalConfirm, setModalConfirm] = useState(null);
const [modalInfo, setModalInfo] = useState(null);
  const [sonidoActivo, setSonidoActivo] = useState(true);
  const idsConocidosRef = useRef(null);

    useEffect(() => {
    cargarTablas();
    if (sec === 'config') return;
    const tTablas = setInterval(cargarTablas, 3000);
    return () => clearInterval(tTablas);
  }, [sec]);
  
  useEffect(() => {
    const lista = pedidos || [];
    if (idsConocidosRef.current === null) {
      idsConocidosRef.current = new Set(lista.map(p => p.id));
      return;
    }
    const nuevos = lista.filter(p => !idsConocidosRef.current.has(p.id) && p.estado === 'Pendiente');
    lista.forEach(p => idsConocidosRef.current.add(p.id));
        if (nuevos.length > 0 && sonidoActivo) {
      if (PushMod.sonarAlertaPedido) PushMod.sonarAlertaPedido();
      else if (PushMod.reproducirTimbreAlerta) PushMod.reproducirTimbreAlerta();
      if (PushMod.mostrarNotificacionLocalNativa) {
        PushMod.mostrarNotificacionLocalNativa(
          'Nuevo pedido en Club Sazón!',
          `Pedido ${nuevos.at(0).numero_pedido} por S/ ${(Number(nuevos.at(0).total || 0)).toFixed(2)}`
        );
      }
        }
    
  }, [pedidos, sonidoActivo]);

  async function cargarTablas() {
    try {
            const hdrs = { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` };
      const [c, pr, rec, cPagos, rds, clis, cjsRes] = await Promise.all([
        obtenerCatalogo(false), obtenerPromociones(false), obtenerRecompensas(false),
        obtenerConfigPagos(), obtenerMotorizados(), obtenerClientesAdmin(),
        fetch(`${SUPABASE_URL}/rest/v1/canjes?select=*&order=creado_en.desc&limit=100`, { headers: hdrs, cache: 'no-store' }).then(r => r.json())
      ]);
      setCatalogo(c); setPromos(pr); setRecompensas(rec);
      setRiders(rds); setClientes(clis);
      setCanjesAdmin(Array.isArray(cjsRes) ? cjsRes : []);
      if (cPagos) setCfg(prev => ({ ...prev, ...cPagos }));
      cargarSucursales().then(s => setSucursalesAdmin(Array.isArray(s) ? s : [])).catch(() => setSucursalesAdmin([]));
      
    } catch (e) { mostrarAviso('Error cargando tablas', e.message); }
  }
  async function agregarCategoriaAdmin() {
    const limpia = nuevaCatTexto.replace(/[|~]/g, '').trim();
    if (!limpia) return mostrarAviso('Campo vacío', 'Escribe el nombre de la categoría.');
    const listaActual = Array.isArray(cfg.categorias_lista) ? cfg.categorias_lista : categorias.filter(c => c !== 'Todas');
    if (listaActual.some(c => c.toLowerCase() === limpia.toLowerCase())) {
      return mostrarAviso('Ya existe', 'Esa categoría ya está creada.');
    }
    const nuevaLista = [...listaActual, limpia];
    const cfgNueva = { ...cfg, categorias_lista: nuevaLista };
    setCfg(cfgNueva);
    setNuevaCatTexto('');
    await guardarConfigPagos(cfgNueva);
    await recargar();
    mostrarAviso('Categoría creada', `Se agregó "${limpia}" al menú.`);
  }

  async function eliminarCategoriaAdmin(catNombre) {
    const listaActual = Array.isArray(cfg.categorias_lista) ? cfg.categorias_lista : [];
    const nuevaLista = listaActual.filter(c => c !== catNombre);
    const cfgNueva = { ...cfg, categorias_lista: nuevaLista };
    setCfg(cfgNueva);
    await guardarConfigPagos(cfgNueva);
    await recargar();
  }
  function confirmarEliminar(titulo, mensaje, onConfirm) {
    setModalConfirm({ titulo, mensaje, onConfirm });
  }
    function mostrarAviso(titulo, mensaje) {
    setModalInfo({ titulo, mensaje });
    }

  async function manejarSubida(callbackUrl) {
    try {
      const sel = await seleccionarImagenGaleria();
      if (!sel) return;
      setSubiendoImg(true);
      const url = await subirImagenStorage(sel);
      setSubiendoImg(false);
      if (url) {
        callbackUrl(url);
        mostrarAviso('Foto cargada', 'La imagen se subió correctamente.');
      } else {
        mostrarAviso('Aviso', 'No se pudo obtener el enlace de la imagen.');
      }
    } catch (e) {
      setSubiendoImg(false);
      mostrarAviso('Error al subir foto', e.message);
    }
  }
    function capturarUbicacionLocalGPS() {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      return mostrarAviso('GPS no disponible', 'Activa la ubicación en tu dispositivo e inténtalo de nuevo.');
    }
    mostrarAviso('Obteniendo GPS...', 'Detectando coordenadas exactas del local.');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        setCfg(prev => ({ ...prev, local_lat: lat, local_lng: lng }));
        mostrarAviso('✅ Ubicación del local capturada', `Latitud: ${lat}\nLongitud: ${lng}\n\nPulsa "GUARDAR CONFIGURACIÓN" para aplicarla.`);
      },
      () => mostrarAviso('Permiso de ubicación', 'Permite el acceso al GPS en tu navegador o teléfono.'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
    }
  
    const hoy = new Date().toDateString();
  const pedidosHoy = pedidos.filter(p => new Date(p.creado_en).toDateString() === hoy && p.estado !== 'Cancelado');
  const ventasHoy = pedidosHoy.reduce((a, p) => a + Number(p.total || 0), 0);
  const pendientes = pedidos.filter(p => p.estado !== 'Completado' && p.estado !== 'Cancelado');
  const historial = pedidos.filter(p => p.estado === 'Completado' || p.estado === 'Cancelado');
  const canjesPendientes = (canjesAdmin || []).filter(c => c.estado === 'Pendiente' || c.estado === 'Solicitado');
  const catsDisponibles = Array.isArray(cfg.categorias_lista) && cfg.categorias_lista.length > 0
    ? cfg.categorias_lista
    : categorias.filter(c => c !== 'Todas');

  const botonesGrid = [
    { id: 'pedidos', tipo: 'pedidos', label: 'Pedidos', badge: pendientes.length },
    { id: 'platos', tipo: 'platos', label: 'Productos', badge: 0 },
    { id: 'promos', tipo: 'promos', label: 'Promociones', badge: 0 },
    { id: 'ofertas', tipo: 'ofertas', label: 'Ofertas', badge: 0 },
    { id: 'novedades', tipo: 'novedades', label: 'Novedades', badge: 0 },
    { id: 'puntos', tipo: 'puntos', label: 'Premios', badge: canjesPendientes.length },
    { id: 'riders', tipo: 'riders', label: 'Motorizados', badge: 0 },
    { id: 'clientes', tipo: 'clientes', label: 'Clientes / Claves', badge: 0 },
    { id: 'pagos', tipo: 'pagos', label: 'Métodos de pago', badge: 0 },
    { id: 'config', tipo: 'config', label: 'Config. negocio', badge: 0 },
    { id: 'sucursales', tipo: 'sucursales', label: 'Sucursales', badge: sucursalesAdmin.length },
    { id: 'historial', tipo: 'historial', label: 'Historial ventas', badge: 0 },
    { id: 'salir', tipo: 'salir', label: 'Cerrar sesión', badge: 0 }
  ];

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      {imgPreview && (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.92)', zIndex: 999, justifyContent: 'center', alignItems: 'center', padding: 16 }}>
          <Image source={{ uri: imgPreview }} style={{ width: '100%', height: 420, borderRadius: 16, resizeMode: 'contain' }} />
          <TouchableOpacity style={[styles.boton, { marginTop: 16, paddingHorizontal: 28 }]} onPress={() => setImgPreview(null)}>
            <Text style={styles.textoBoton}>CERRAR COMPROBANTE</Text>
          </TouchableOpacity>
        </View>
      )}
      {modalConfirm && (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.88)', zIndex: 1000, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
          <View style={{ width: '100%', maxWidth: 380, backgroundColor: TARJETA, borderRadius: 20, borderWidth: 2, borderColor: DORADO, padding: 20 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <View style={{ backgroundColor: ROJO, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
                <Text style={{ color: '#FFF', fontSize: 10, fontWeight: '900' }}>CLUB SAZÓN</Text>
              </View>
              <Text style={{ color: DORADO, fontSize: 16, fontWeight: '900', flex: 1 }}>{modalConfirm.titulo}</Text>
            </View>
            <Text style={{ color: '#E5E7EB', fontSize: 14, lineHeight: 20, marginBottom: 18 }}>{modalConfirm.mensaje}</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                style={{ flex: 1, backgroundColor: '#1F2937', borderWidth: 1, borderColor: '#4B5563', borderRadius: 12, paddingVertical: 12, alignItems: 'center' }}
                onPress={() => setModalConfirm(null)}
              >
                <Text style={{ color: '#E5E7EB', fontWeight: '800', fontSize: 13 }}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{ flex: 1, backgroundColor: ROJO, borderRadius: 12, paddingVertical: 12, alignItems: 'center' }}
                onPress={async () => {
                  const fn = modalConfirm.onConfirm;
                  setModalConfirm(null);
                  try { await fn(); await cargarTablas(); } catch (e) { mostrarAviso('Error', e.message); }
                }}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 13 }}>Sí, confirmar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
                        {modalInfo && (
        <View style={{ position: typeof document !== 'undefined' ? 'fixed' : 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.85)', zIndex: 1100, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
          <View style={{ width: '100%', maxWidth: 360, backgroundColor: TARJETA, borderRadius: 20, borderWidth: 2, borderColor: DORADO, padding: 20 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <View style={{ backgroundColor: ROJO, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
                <Text style={{ color: '#FFF', fontSize: 10, fontWeight: '900' }}>CLUB SAZÓN</Text>
              </View>
              <Text style={{ color: DORADO, fontSize: 16, fontWeight: '900', flex: 1 }}>{modalInfo.titulo}</Text>
            </View>
            <Text style={{ color: '#E5E7EB', fontSize: 14, lineHeight: 20, marginBottom: 18 }}>{modalInfo.mensaje}</Text>
            <TouchableOpacity
              style={{ backgroundColor: ROJO, borderRadius: 12, paddingVertical: 12, alignItems: 'center' }}
              onPress={() => setModalInfo(null)}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 13 }}>Entendido</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
        
      <View style={styles.tarjeta}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <Text style={styles.subtitulo}>ADMINISTRACIÓN</Text>
            <Text style={[styles.titulo, { marginBottom: 0 }]}>Panel Principal</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
            <TouchableOpacity
              onPress={() => { const next = !sonidoActivo; setSonidoActivo(next); if (next) reproducirTimbreAlerta(); }}
              style={{ backgroundColor: sonidoActivo ? '#16A34A' : '#374151', paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10 }}
            >
              <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 11 }}>{sonidoActivo ? '🔔' : '🔕'}</Text>
            </TouchableOpacity>
            {sec !== 'inicio' && (
              <TouchableOpacity style={[styles.botonSecundario, { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 }]} onPress={() => setSec('inicio')}>
                <Text style={{ color: DORADO, fontWeight: '900', fontSize: 12 }}>← MENÚ</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>

      {sec === 'inicio' && (
        <View>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
            <View style={{ flex: 1, backgroundColor: TARJETA, borderWidth: 1, borderColor: BORDE, borderRadius: 14, paddingVertical: 12, alignItems: 'center' }}>
              <Text style={{ color: '#9CA3AF', fontSize: 10, fontWeight: '800' }}>PEDIDOS HOY</Text>
              <Text style={{ color: '#FFF', fontSize: 20, fontWeight: '900', marginTop: 2 }}>{pedidosHoy.length}</Text>
            </View>
            <View style={{ flex: 1, backgroundColor: TARJETA, borderWidth: 1, borderColor: BORDE, borderRadius: 14, paddingVertical: 12, alignItems: 'center' }}>
              <Text style={{ color: '#9CA3AF', fontSize: 10, fontWeight: '800' }}>PENDIENTES</Text>
              <Text style={{ color: ROJO, fontSize: 20, fontWeight: '900', marginTop: 2 }}>{pendientes.length}</Text>
            </View>
            <View style={{ flex: 1, backgroundColor: TARJETA, borderWidth: 1, borderColor: BORDE, borderRadius: 14, paddingVertical: 12, alignItems: 'center' }}>
              <Text style={{ color: '#9CA3AF', fontSize: 10, fontWeight: '800' }}>VENTAS HOY</Text>
              <Text style={{ color: DORADO, fontSize: 18, fontWeight: '900', marginTop: 2 }}>S/ {ventasHoy.toFixed(0)}</Text>
            </View>
          </View>

          <View style={styles.cuadricula3}>
            {botonesGrid.map(b => (
              <TouchableOpacity
                key={b.id}
                style={[styles.itemCuadricula, b.id === 'salir' && { borderColor: '#374151' }]}
                onPress={() => b.id === 'salir' ? cerrarSesion() : setSec(b.id)}
              >
                {b.badge > 0 && (
                  <View style={{ position: 'absolute', top: 8, right: 8, backgroundColor: ROJO, borderRadius: 12, minWidth: 22, height: 22, paddingHorizontal: 6, justifyContent: 'center', alignItems: 'center', zIndex: 5 }}>
                    <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '900' }}>{b.badge}</Text>
                  </View>
                )}
                <View style={styles.iconoCuadriculaBox}>
                  <IconoAdminGrid tipo={b.tipo} />
                </View>
                <Text style={[styles.labelCuadricula, { color: '#FFFFFF', fontWeight: '800' }]}>{b.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

                  {sec === 'pedidos' && (() => {
        const ahoraLima = new Date(Date.now() - 4 * 3600 * 1000);
        const inicioHoyUtc = Date.UTC(ahoraLima.getUTCFullYear(), ahoraLima.getUTCMonth(), ahoraLima.getUTCDate()) + 4 * 3600 * 1000;
        const msDia = 24 * 3600 * 1000;
        const inicioAyerUtc = inicioHoyUtc - msDia;
        const diaSem = ahoraLima.getUTCDay() === 0 ? 6 : ahoraLima.getUTCDay() - 1;
        const inicioSemanaUtc = inicioHoyUtc - diaSem * msDia;
        const inicioSemanaPasadaUtc = inicioSemanaUtc - 7 * msDia;
        const inicioMesUtc = Date.UTC(ahoraLima.getUTCFullYear(), ahoraLima.getUTCMonth(), 1) + 4 * 3600 * 1000;
        const inicioMesPasadoUtc = Date.UTC(ahoraLima.getUTCFullYear(), ahoraLima.getUTCMonth() - 1, 1) + 4 * 3600 * 1000;
        const tsP = (p) => new Date(p.creado_en).getTime();

        const ordenarCola = (lista) => {
          const sinCancelados = lista.filter(p => p.estado !== 'Cancelado');
          const nuevosPend = sinCancelados.filter(p => p.estado === 'Pendiente').sort((a, b) => tsP(b) - tsP(a));
          const enProceso = sinCancelados.filter(p => p.estado !== 'Pendiente' && p.estado !== 'Completado').sort((a, b) => tsP(a) - tsP(b));
          const completados = sinCancelados.filter(p => p.estado === 'Completado').sort((a, b) => tsP(b) - tsP(a));
          return [...nuevosPend, ...enProceso, ...completados];
        };

        const pActivos = ordenarCola(pendientes);
        const pHoy = ordenarCola(pedidos.filter(p => tsP(p) >= inicioHoyUtc));
        
