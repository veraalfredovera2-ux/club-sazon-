import React, { useState, useEffect, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, Image, Platform, Modal, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { styles, ROJO, DORADO, TARJETA, BORDE } from './estilos';
import { LOGO } from './pantallas';
import { mostrarAviso, pedirConfirmacion, reproducirTimbreAlerta } from './avisos';
import { mostrarNotificacionLocalNativa } from './push';
import {
  categorias, obtenerCatalogo, guardarProductoAdmin, eliminarProductoAdmin,
  obtenerPromociones, guardarPromocionAdmin, eliminarPromocionAdmin,
  obtenerRecompensas, guardarRecompensaAdmin, eliminarRecompensaAdmin,
  obtenerMotorizados, crearMotorizadoAdmin, eliminarMotorizadoAdmin, actualizarHorarioRiderAdmin,
  obtenerClientesAdmin, cambiarClaveClienteAdmin, liquidarEfectivoRiderAdmin, liquidarPedidoIndividualAdmin,
  actualizarEstadoPedidoAdmin,
  obtenerConfigPagos, guardarConfigPagos, subirImagenGaleria, verificarEstadoLocalPeru
} from './servicios';

function IconoAdminGrid({ tipo }) {
  const mapaIconos = {
    pedidos: 'receipt-outline',
    platos: 'restaurant-outline',
    promos: 'gift-outline',
    ofertas: 'pricetag-outline',
    novedades: 'megaphone-outline',
    puntos: 'trophy-outline',
    riders: 'bicycle-outline',
    clientes: 'people-outline',
    pagos: 'qr-code-outline',
    config: 'settings-outline',
    historial: 'stats-chart-outline',
        salir: 'log-out-outline'
  };
  return (
    <View style={{
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: '#22090C',
      borderWidth: 1.5,
      borderColor: 'rgba(255, 23, 23, 0.45)',
      alignItems: 'center',
      justifyContent: 'center'
    }}>
      <Ionicons name={mapaIconos[tipo] || 'apps-outline'} size={24} color={ROJO} />
    </View>
  );
}

export function VistaAdmin({ usuario, pedidos, recargar, onConfirmarAdmin, onCompletar, onCancelar, cerrarSesion, cargando }) {
  const [sec, setSec] = useState('inicio');
  const [filtroHist, setFiltroHist] = useState('Todos');
  const [catalogo, setCatalogo] = useState([]);
  const [promos, setPromos] = useState([]);
  const [recompensas, setRecompensas] = useState([]);
  const [canjesAdmin, setCanjesAdmin] = useState([]);
  const [subTabPremios, setSubTabPremios] = useState('canjes');
  const [periodoCanje, setPeriodoCanje] = useState('hoy');
  const [periodoVenta, setPeriodoVenta] = useState('hoy');
  const [riders, setRiders] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [busqCli, setBusqCli] = useState('');
  const [clavesNuevas, setClavesNuevas] = useState({});
  const [horariosEdit, setHorariosEdit] = useState({});
  const [nuevoRider, setNuevoRider] = useState({ nombre_completo: '', telefono: '', password: '', direccion_predeterminada: 'Lun a Dom: 12:00 pm - 10:00 pm' });
  const [nuevaCatTexto, setNuevaCatTexto] = useState('');
  const [cfg, setCfg] = useState({
    titularLimpio: 'Club Sazón', qr_yape: '', qr_plin: '',
    local_lat: '-12.069706', local_lng: '-77.033827',
    tarifa_base: '4.00', tarifa_km: '1.50', local_cerrado: false,
    puntos_rider: '10', hora_apertura: '12:00 PM', hora_cierre: '11:00 PM',
    categorias_lista: categorias.filter(c => c !== 'Todas')
  });
  const [editProd, setEditProd] = useState(null);
  const [editPromo, setEditPromo] = useState(null);
  const [editRec, setEditRec] = useState(null);
  const [subiendoImg, setSubiendoImg] = useState(false);
  const [imgPreview, setImgPreview] = useState(null);
  const [sonidoActivo, setSonidoActivo] = useState(true);
  const idsConocidosRef = useRef(null);

  useEffect(() => {
    cargarTablas();
    const tTablas = setInterval(cargarTablas, 3000);
    return () => clearInterval(tTablas);
  }, []);

  useEffect(() => {
    const lista = pedidos || [];
    if (idsConocidosRef.current === null) {
      idsConocidosRef.current = new Set(lista.map(p => p.id));
      return;
    }
    const nuevos = lista.filter(p => !idsConocidosRef.current.has(p.id) && p.estado === 'Pendiente');
    lista.forEach(p => idsConocidosRef.current.add(p.id));
    if (nuevos.length > 0 && sonidoActivo) {
      reproducirTimbreAlerta();
      mostrarNotificacionLocalNativa(
        'Nuevo pedido en Club Sazón!',
        `Pedido ${nuevos.at(0).numero_pedido} por S/ ${(Number(nuevos.at(0).total || 0)).toFixed(2)}`
      );
    }
  }, [pedidos, sonidoActivo]);

  async function cargarTablas() {
    try {
      const sbUrl = 'https://pripxtsriyxhafevokjg.supabase.co/rest/v1';
      const sbKey = 'sb_publishable_ShY2V3Oh7gB4ZHSBzI5o_Q_GSMxzmds';
      const hdrs = { apikey: sbKey, Authorization: `Bearer ${sbKey}` };
      const [c, pr, rec, cPagos, rds, clis, cjsRes] = await Promise.all([
        obtenerCatalogo(false), obtenerPromociones(false), obtenerRecompensas(false),
        obtenerConfigPagos(), obtenerMotorizados(), obtenerClientesAdmin(),
        fetch(`${sbUrl}/canjes?select=*&order=creado_en.desc&limit=100`, { headers: hdrs, cache: 'no-store' }).then(r => r.ok ? r.json() : []).catch(() => [])
      ]);
      setCatalogo(c); setPromos(pr); setRecompensas(rec);
      setRiders(rds); setClientes(clis);
      setCanjesAdmin(Array.isArray(cjsRes) ? cjsRes : []);
      if (cPagos) setCfg(prev => ({ ...prev, ...cPagos }));
    } catch (e) {
    }

  async function agregarCategoriaAdmin() {
    const limpia = String(nuevaCatTexto || '').replace(/[|~]/g, '').trim();
    if (!limpia) return mostrarAviso('Nombre vacío', 'Escribe el nombre de la nueva categoría.');
    const actuales = Array.isArray(cfg.categorias_lista) ? cfg.categorias_lista : categorias.filter(c => c !== 'Todas');
    if (actuales.some(x => x.toLowerCase() === limpia.toLowerCase())) {
      return mostrarAviso('Ya existe', `La categoría "${limpia}" ya está en la lista.`);
    }
    const actualizada = { ...cfg, categorias_lista: [...actuales, limpia] };
    setCfg(actualizada);
    setNuevaCatTexto('');
    try {
      await guardarConfigPagos(actualizada);
      mostrarAviso('Categoría agregada', `"${limpia}" ya está disponible para tus platos y clientes.`);
    } catch (e) { mostrarAviso('Error', e.message); }
  }

  function quitarCategoriaAdmin(catNombre) {
    const actuales = Array.isArray(cfg.categorias_lista) ? cfg.categorias_lista : categorias.filter(c => c !== 'Todas');
    if (actuales.length <= 1) return mostrarAviso('Aviso', 'Debe quedar al menos una categoría activa.');
    pedirConfirmacion(
      'Quitar categoría',
      `¿Eliminar la categoría "${catNombre}" de la lista? (Los platos ya creados no se borran).`,
      async () => {
        const actualizada = { ...cfg, categorias_lista: actuales.filter(x => x !== catNombre) };
        setCfg(actualizada);
        try {
          await guardarConfigPagos(actualizada);
          mostrarAviso('Categoría quitada', `"${catNombre}" fue eliminada de la lista.`);
        } catch (e) { mostrarAviso('Error', e.message); }
      }
    );
  }

  async function manejarSubida(alCompletar) {
    setSubiendoImg(true);
    try {
      const url = await subirImagenGaleria();
      if (url) { alCompletar(url); mostrarAviso('Imagen cargada', 'La foto se comprimió y quedó lista para guardar.'); }
    } catch (e) { mostrarAviso('Error al subir', e.message); } finally { setSubiendoImg(false); }
  }
    async function capturarGpsLocal() {
    if (Platform.OS !== 'web') {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          return mostrarAviso('Permiso GPS', 'Activa el permiso de ubicación en tu teléfono.');
        }
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        setCfg(prev => ({ ...prev, local_lat: pos.coords.latitude.toFixed(6), local_lng: pos.coords.longitude.toFixed(6) }));
        mostrarAviso('Ubicación capturada', 'Coordenadas del local listas. Pulsa Guardar.');
      } catch (e) {
        mostrarAviso('GPS no disponible', 'Ingresa latitud y longitud manualmente.');
      }
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      return mostrarAviso('GPS no disponible', 'Ingresa latitud y longitud manualmente.');
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCfg(prev => ({ ...prev, local_lat: pos.coords.latitude.toFixed(6), local_lng: pos.coords.longitude.toFixed(6) }));
        mostrarAviso('Ubicación capturada', 'Coordenadas del local listas. Pulsa Guardar.');
      },
      () => mostrarAviso('Permiso denegado', 'Activa el GPS en tu navegador para capturar la ubicación del local.'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  function confirmarEliminar(titulo, mensaje, accion) {
    pedirConfirmacion(titulo, mensaje, async () => {
      try { await accion(); await cargarTablas(); mostrarAviso('Eliminado', 'El registro fue eliminado.'); }
      catch (e) { mostrarAviso('Error al eliminar', e.message); }
    });
  }

  function abrirWhatsAppDirecto(telefono, texto) {
    const limpio = String(telefono || '').replace(/\D/g, '');
    if (limpio.length < 6) return mostrarAviso('Sin teléfono', 'No hay número registrado.');
    const telFinal = limpio.length === 9 ? '51' + limpio : limpio;
    const baseWa = 'https://wa.me';
    Linking.openURL(`${baseWa}${telFinal}?text=${encodeURIComponent(texto)}`);
  }

  const estadoLocalPeruAdmin = verificarEstadoLocalPeru(cfg);
  const hoyStr = new Date().toDateString();
  const activos = (pedidos || []).filter(p => p.estado !== 'Completado' && p.estado !== 'Cancelado');
  const pendientes = (pedidos || []).filter(p => p.estado === 'Pendiente');
  const pedidosHoy = (pedidos || []).filter(p => new Date(p.creado_en).toDateString() === hoyStr);
  const ventasHoy = pedidosHoy.filter(p => p.estado === 'Completado').reduce((a, p) => a + Number(p.total || 0), 0);
  const historial = (pedidos || []).filter(p => p.estado === 'Completado' || p.estado === 'Cancelado');
  const completados = historial.filter(p => p.estado === 'Completado');
  const ventasTotales = completados.reduce((acc, p) => acc + Number(p.total || 0), 0);

    const canjesPendientes = (canjesAdmin || []).filter(c => c.estado === 'Pendiente' || c.estado === 'Solicitado');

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
    { id: 'historial', tipo: 'historial', label: 'Historial ventas', badge: 0 },
    { id: 'salir', tipo: 'salir', label: 'Cerrar sesión', badge: 0 }
  ];

  return (
    <ScrollView contentContainerStyle={styles.contenido}>
      <Modal transparent animationType="fade" visible={Boolean(imgPreview)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'center', alignItems: 'center', padding: 16 }}>
          <View style={{ width: '100%', maxWidth: 420, backgroundColor: TARJETA, borderRadius: 16, borderWidth: 1.5, borderColor: DORADO, padding: 14, alignItems: 'center' }}>
            <Text style={{ color: DORADO, fontWeight: '900', fontSize: 15, marginBottom: 10 }}>COMPROBANTE DE PAGO</Text>
            {!!imgPreview && <Image source={{ uri: imgPreview }} style={{ width: '100%', height: 340, borderRadius: 10, backgroundColor: '#000' }} resizeMode="contain" />}
            <TouchableOpacity style={[styles.boton, { width: '100%', marginTop: 12 }]} onPress={() => setImgPreview(null)}>
              <Text style={styles.textoBoton}>Cerrar vista</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        {sec !== 'inicio' ? (
          <TouchableOpacity
            onPress={() => setSec('inicio')}
            style={{ backgroundColor: '#1E1E28', borderWidth: 1, borderColor: DORADO, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 }}
          >
            <Text style={{ color: DORADO, fontWeight: '900', fontSize: 12 }}>← Panel Principal</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Image source={LOGO} style={{ width: 38, height: 38, borderRadius: 19 }} resizeMode="contain" />
            <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 14 }}>EL SAZÓN ORIENTAL</Text>
          </View>
        )}

        <TouchableOpacity
          onPress={() => {
            const nuevoEstado = !sonidoActivo;
            setSonidoActivo(nuevoEstado);
            if (nuevoEstado) {
              reproducirTimbreAlerta();
              if (Platform.OS === 'web' && typeof window !== 'undefined' && 'Notification' in window && Notification.permission !== 'granted') {
                try { Notification.requestPermission(); } catch (e) {}
              }
              mostrarAviso('🔔 Alertas sonoras activadas', 'Acabas de escuchar el timbre de prueba. Cada nuevo pedido sonará automáticamente.');
            }
          }}
          style={{ backgroundColor: sonidoActivo ? '#16A34A' : '#374151', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 }}
        >
          <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 11 }}>{sonidoActivo ? '🔔 SONIDO ON' : '🔕 SONIDO OFF'}</Text>
        </TouchableOpacity>
      </View>

      <View style={{ backgroundColor: TARJETA, borderWidth: 1.5, borderColor: ROJO, borderRadius: 16, padding: 14, marginBottom: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ flex: 1, paddingRight: 10 }}>
          <Text style={{ color: '#9CA3AF', fontSize: 11, fontWeight: '800' }}>PANEL DE ADMINISTRACIÓN • {estadoLocalPeruAdmin.horaPeru} (PERÚ)</Text>
          <Text style={{ color: DORADO, fontSize: 22, fontWeight: '900', marginVertical: 2 }} numberOfLines={1}>{usuario.nombre_completo}</Text>
          <Text style={{ color: estadoLocalPeruAdmin.cerrado ? '#EF4444' : '#22C55E', fontSize: 11, fontWeight: '900' }}>
            {estadoLocalPeruAdmin.cerrado
              ? (estadoLocalPeruAdmin.motivo === 'manual' ? '🔴 LOCAL CERRADO MANUALMENTE' : `🔴 CERRADO POR HORARIO (${cfg.hora_apertura || '12:00'} - ${cfg.hora_cierre || '23:00'})`)
              : `🟢 LOCAL ABIERTO (${cfg.hora_apertura || '12:00'} - ${cfg.hora_cierre || '23:00'})`}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => setSec('pedidos')}
          style={{ backgroundColor: ROJO, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 10, alignItems: 'center', minWidth: 74 }}
        >
          <Text style={{ color: '#FFF', fontSize: 22, fontWeight: '900', lineHeight: 24 }}>{activos.length}</Text>
          <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '800' }}>Activos</Text>
        </TouchableOpacity>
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
                <Text style={styles.labelCuadricula}>{b.label}</Text>
              </TouchableOpacity>
            ))}
      </View>
</View>
      )}
      {sec === 'pedidos' && (
        <View>
          <Text style={styles.titulo}>PEDIDOS EN TIEMPO REAL ({activos.length})</Text>
          {activos.length === 0 ? (
            <View style={styles.tarjetaVacia}><Text style={styles.textoVacio}>No hay pedidos pendientes en este momento.</Text></View>
          ) : (
            activos.map(p => {
              const esDel = p.tipo_entrega === 'DELIVERY';
              const partsComp = String(p.notas || '').split('| COMPROBANTE:');
              const notaLimpia = (partsComp.at(0) || '').trim();
              const urlComp = partsComp.length > 1 ? partsComp.at(1).trim() : '';
              const telCliente = p.perfiles?.telefono || '';
              return (
                <View key={p.id} style={styles.tarjetaPedido}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={styles.nombreProducto}>{p.numero_pedido} • {p.perfiles?.nombre_completo || 'Cliente'}</Text>
                    <View style={styles.estadoPedido}><Text style={styles.textoEstado}>{p.estado}</Text></View>
                  </View>
                  <Text style={styles.descripcionPedido}>Tel: {telCliente} • {p.tipo_entrega} • Pago: {p.metodo_pago}</Text>
                  <Text style={[styles.descripcionPedido, { color: DORADO, fontWeight: '800' }]}>
                    {p.recibido_cliente ? '✅ Recepción confirmada por cliente' : '⏳ Pendiente de recepción por cliente'}
                  </Text>
                  {esDel && <Text style={styles.descripcionPedido}>Dir: {p.distrito} - {String(p.direccion || '').split('|').at(0)}</Text>}
                  {!!notaLimpia && <Text style={[styles.descripcionPedido, { color: DORADO }]}>Nota: {notaLimpia}</Text>}
                  {!!urlComp && (
                    <TouchableOpacity style={[styles.boton, { backgroundColor: '#7C3AED', marginTop: 6, paddingVertical: 8 }]} onPress={() => setImgPreview(urlComp)}>
                      <Text style={styles.textoBoton}>🖼️ VER CAPTURA DE PAGO ({p.metodo_pago.toUpperCase()})</Text>
                    </TouchableOpacity>
                  )}
                  {(p.pedido_detalles || []).map(d => (
                    <Text key={d.id} style={styles.descripcionPedido}>• {d.cantidad}x {d.nombre_producto} (S/ {Number(d.subtotal).toFixed(2)})</Text>
                  ))}
                  {!!p.rider_nombre && <Text style={[styles.descripcionPedido, { color: '#93C5FD', fontWeight: '800' }]}>Motorizado: {p.rider_nombre} ({p.estado_rider})</Text>}
                  <Text style={styles.totalPedidoTexto}>Total: S/ {Number(p.total).toFixed(2)}</Text>
                  {!!telCliente && (
                    <TouchableOpacity
                      style={[styles.boton, { backgroundColor: '#128C7E', marginTop: 8, paddingVertical: 9 }]}
                      onPress={() => abrirWhatsAppDirecto(telCliente, `Hola ${p.perfiles?.nombre_completo || 'Cliente'}, te escribimos de El Sazón Oriental sobre tu pedido ${p.numero_pedido}.`)}
                    >
                      <Text style={styles.textoBoton}>💬 WHATSAPP AL CLIENTE</Text>
                    </TouchableOpacity>
                  )}
                  {p.estado === 'Pendiente' && (
                    <TouchableOpacity
                      style={styles.boton}
                      onPress={async () => {
                        await actualizarEstadoPedidoAdmin(p, 'Aceptado por el local');
                        await recargar();
                        mostrarAviso('Pedido aceptado', 'El cliente fue notificado.');
                      }}
                      disabled={cargando}
                    >
                      <Text style={styles.textoBoton}>✅ ACEPTAR PEDIDO</Text>
                    </TouchableOpacity>
                  )}
                  {p.estado === 'Aceptado por el local' && (
                    <TouchableOpacity
                      style={[styles.boton, { backgroundColor: '#D97706', marginTop: 6 }]}
                      onPress={async () => {
                        await actualizarEstadoPedidoAdmin(p, 'En preparación');
                        await recargar();
                        mostrarAviso('En preparación', 'Se notificó al cliente que su pedido se está preparando.');
                      }}
                      disabled={cargando}
                    >
                      <Text style={styles.textoBoton}>🍳 MARCAR EN PREPARACIÓN</Text>
                    </TouchableOpacity>
                  )}
                  {p.estado === 'En preparación' && (
                    <TouchableOpacity
                      style={[styles.boton, { backgroundColor: '#0284C7', marginTop: 6 }]}
                      onPress={async () => {
                        await actualizarEstadoPedidoAdmin(p, 'Listo');
                        await recargar();
                        mostrarAviso(
                          esDel ? 'Listo para recoger' : 'Listo en local',
                          esDel ? 'Se notificó a los repartidores.' : 'Se notificó al cliente que puede recoger su pedido.'
                        );
                      }}
                      disabled={cargando}
                    >
                      <Text style={styles.textoBoton}>
                        {esDel ? '🛵 LISTO PARA RECOGER (AVISAR RIDERS)' : '🛍️ LISTO PARA RECOJO EN LOCAL'}
                      </Text>
                    </TouchableOpacity>
                  )}
                                      {p.estado !== 'Pendiente' && (!esDel || p.recibido_cliente) && (
                    <TouchableOpacity style={[styles.boton, { backgroundColor: '#16A34A', marginTop: 6 }]} onPress={() => onCompletar(p)} disabled={cargando}>
                      <Text style={styles.textoBoton}>★ MARCAR ENTREGADO Y DAR PUNTOS</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    style={[styles.boton, styles.botonSecundario]}
                    onPress={() => pedirConfirmacion(
                      'Cancelar y anular pedido',
                      `¿Seguro que deseas cancelar el pedido ${p.numero_pedido}? Si ya había acreditado puntos al cliente, se descontarán automáticamente.`,
                      () => onCancelar(p)
                    )}
                    disabled={cargando}
                  >
                    <Text style={styles.textoBoton}>✕ CANCELAR PEDIDO / ANULAR</Text>
                  </TouchableOpacity>
                </View>
              );
            })
          )}
        </View>
      )}

      {sec === 'historial' && (() => {
        const histFiltrado = filtroHist === 'Todos'
          ? historial
          : historial.filter(p => p.estado === filtroHist);

        const gruposDia = {};
        histFiltrado.forEach(p => {
          const fechaObj = new Date(p.creado_en);
          const claveDia = fechaObj.toLocaleDateString('es-PE', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
          if (!gruposDia[claveDia]) {
            gruposDia[claveDia] = { fecha: claveDia, lista: [], totalDia: 0, ok: 0, canc: 0 };
          }
          gruposDia[claveDia].lista.push(p);
          if (p.estado === 'Completado') {
            gruposDia[claveDia].totalDia += Number(p.total || 0);
            gruposDia[claveDia].ok += 1;
          } else {
            gruposDia[claveDia].canc += 1;
          }
        });
        const diasOrdenados = Object.values(gruposDia);

        return (
          <View>
            <View style={styles.tarjetaPedido}>
              <Text style={styles.nombreProducto}>RESUMEN DE VENTAS COMPLETADAS</Text>
              <Text style={[styles.precioProducto, { fontSize: 22, color: '#22C55E', marginTop: 4 }]}>S/ {ventasTotales.toFixed(2)}</Text>
              <Text style={styles.descripcionPedido}>Pedidos completados: {completados.length} • Cancelados: {historial.length - completados.length}</Text>
            </View>

            <Text style={styles.titulo}>DESGLOSE DE EFECTIVO POR MOTORIZADO</Text>
            {riders.map(r => {
              const pedsEfectivoPendientes = completados.filter(
                p => p.rider_id === r.id && p.metodo_pago === 'Efectivo' && p.estado_rider !== 'Liquidado en caja'
              );
              const totalPendiente = pedsEfectivoPendientes.reduce((a, p) => a + Number(p.total || 0), 0);
              return (
                <View key={r.id} style={styles.tarjetaPedido}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={styles.nombreProducto}>{r.nombre_completo}</Text>
                    <Text style={{ color: totalPendiente > 0 ? '#EF4444' : '#22C55E', fontWeight: '900', fontSize: 15 }}>
                      {totalPendiente > 0 ? `Debe: S/ ${totalPendiente.toFixed(2)}` : 'Al día ✓'}
                    </Text>
                  </View>
                  <Text style={styles.descripcionPedido}>Pedidos en efectivo sin liquidar: {pedsEfectivoPendientes.length}</Text>
                  {pedsEfectivoPendientes.map(pe => (
                    <View
                      key={pe.id}
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        backgroundColor: '#13131A',
                        borderWidth: 1,
                        borderColor: BORDE,
                        borderRadius: 10,
                        padding: 10,
                        marginTop: 8
                      }}
                    >
                      <View style={{ flex: 1, paddingRight: 8 }}>
                        <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 13 }}>
                          {pe.numero_pedido} • S/ {Number(pe.total || 0).toFixed(2)}
                        </Text>
                        <Text style={{ color: '#9CA3AF', fontSize: 11 }}>
                          Cliente: {pe.perfiles?.nombre_completo || 'Cliente'} • {new Date(pe.creado_en).toLocaleDateString()}
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={{ backgroundColor: '#16A34A', paddingHorizontal: 10, paddingVertical: 8, borderRadius: 8 }}
                        onPress={() => pedirConfirmacion(
                          'Liquidar pedido individual',
                          `¿Confirmas que ${r.nombre_completo} entregó los S/ ${Number(pe.total || 0).toFixed(2)} del pedido ${pe.numero_pedido}?`,
                          async () => {
                            await liquidarPedidoIndividualAdmin(pe.id);
                            await recargar();
                            mostrarAviso('Liquidado', `Pedido ${pe.numero_pedido} marcado como recibido en caja.`);
                          }
                        )}
                      >
                        <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 11 }}>✓ Recibido</Text>
                      </TouchableOpacity>
                    </View>
                  ))}

                  {totalPendiente > 0 && (
                    <TouchableOpacity
                      style={[styles.boton, { backgroundColor: '#0284C7', marginTop: 10, paddingVertical: 9 }]}
                      onPress={() => pedirConfirmacion(
                        'Liquidar todo el efectivo del repartidor',
                        `¿Confirmas que ${r.nombre_completo} entregó el total completo de S/ ${totalPendiente.toFixed(2)}?`,
                        async () => {
                          await liquidarEfectivoRiderAdmin(r.id);
                          await recargar();
                          mostrarAviso('Caja al día', `Se liquidó todo el efectivo pendiente de ${r.nombre_completo}.`);
                        }
                      )}
                    >
                      <Text style={styles.textoBoton}>💵 LIQUIDAR TODO EL BLOQUE (S/ {totalPendiente.toFixed(2)})</Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })}

            <Text style={styles.titulo}>REGISTRO DIARIO DE PEDIDOS Y VENTAS</Text>
            <View style={{ flexDirection: 'row', gap: 6, marginBottom: 12 }}>
              {[
                { id: 'Todos', label: `Todos (${historial.length})` },
                { id: 'Completado', label: `Completados (${completados.length})` },
                { id: 'Cancelado', label: `Cancelados (${historial.length - completados.length})` }
              ].map(f => (
                <TouchableOpacity
                  key={f.id}
                  onPress={() => setFiltroHist(f.id)}
                  style={[styles.categoria, filtroHist === f.id && styles.categoriaActiva, { flex: 1, alignItems: 'center', marginRight: 0 }]}
                >
                  <Text style={styles.textoCategoria}>{f.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {diasOrdenados.length === 0 ? (
              <View style={styles.tarjetaVacia}><Text style={styles.textoVacio}>No hay registros en este filtro.</Text></View>
            ) : (
              diasOrdenados.map(dia => (
                <View key={dia.fecha} style={[styles.tarjetaPedido, { borderColor: DORADO }]}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: BORDE, paddingBottom: 8, marginBottom: 8 }}>
                    <View>
                      <Text style={{ color: DORADO, fontWeight: '900', fontSize: 14 }}>{dia.fecha.toUpperCase()}</Text>
                      <Text style={{ color: '#9CA3AF', fontSize: 11 }}>Completados: {dia.ok} • Cancelados: {dia.canc}</Text>
                    </View>
                    <Text style={{ color: '#22C55E', fontWeight: '900', fontSize: 17 }}>S/ {dia.totalDia.toFixed(2)}</Text>
                  </View>
                                  {dia.lista.map(p => (
                    <View key={p.id} style={{ backgroundColor: '#0D0E13', borderRadius: 10, padding: 10, marginBottom: 8, borderWidth: 1, borderColor: BORDE }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text style={styles.nombreProducto}>{p.numero_pedido} • {p.perfiles?.nombre_completo || 'Cliente'}</Text>
                        <View style={[styles.estadoPedido, p.estado === 'Cancelado' && { backgroundColor: '#471D1D', borderColor: '#EF4444' }]}>
                          <Text style={styles.textoEstado}>{p.estado}</Text>
                        </View>
                      </View>
                      <Text style={styles.descripcionPedido}>
                        {new Date(p.creado_en).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {p.metodo_pago} ({p.tipo_entrega})
                      </Text>
                      {!!p.rider_nombre && <Text style={[styles.descripcionPedido, { color: DORADO }]}>Motorizado: {p.rider_nombre} ({p.estado_rider})</Text>}
                      <Text style={styles.totalPedidoTexto}>Total: S/ {Number(p.total).toFixed(2)}</Text>
                      {p.estado === 'Completado' && (
                        <TouchableOpacity
                          style={[styles.boton, styles.botonSecundario, { marginTop: 6, paddingVertical: 8 }]}
                          onPress={() => pedirConfirmacion(
                            'Anular venta y descontar puntos',
                            `¿El cliente devolvió el pedido ${p.numero_pedido}? Se cambiará a Cancelado y se le descontarán los puntos ganados en esta compra.`,
                            () => onCancelar(p)
                          )}
                          disabled={cargando}
                        >
                          <Text style={[styles.textoBoton, { fontSize: 12 }]}>✕ ANULAR PEDIDO Y DESCONTAR PUNTOS</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  ))}
                </View>
              ))
            )}
          </View>
        );
      })()}

      {sec === 'platos' && (
        <View>
          <View style={styles.tarjetaPedido}>
            <Text style={styles.nombreProducto}>GESTIONAR CATEGORÍAS DEL MENÚ</Text>
            <Text style={styles.descripcionPedido}>Añade o quita categorías (se actualizan al instante para los clientes):</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
              <TextInput
                style={[styles.campo, { flex: 1, marginBottom: 0 }]}
                placeholder="Nueva categoría (ej. Combos)"
                placeholderTextColor="#6B7280"
                value={nuevaCatTexto}
                onChangeText={setNuevaCatTexto}
              />
              <TouchableOpacity
                style={[styles.boton, { marginTop: 0, paddingHorizontal: 14, backgroundColor: '#16A34A' }]}
                onPress={agregarCategoriaAdmin}
              >
                <Text style={styles.textoBoton}>+ Añadir</Text>
              </TouchableOpacity>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
              {(cfg.categorias_lista || categorias.filter(c => c !== 'Todas')).map(cat => (
                <View
                  key={cat}
                  style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#1A1A24', borderWidth: 1, borderColor: DORADO, borderRadius: 20, paddingLeft: 12, paddingRight: 6, paddingVertical: 5, gap: 6 }}
                >
                  <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 12 }}>{cat}</Text>
                  <TouchableOpacity
                    onPress={() => quitarCategoriaAdmin(cat)}
                    style={{ backgroundColor: ROJO, width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 11 }}>✕</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          </View>

          <TouchableOpacity
            style={styles.boton}
            onPress={() => setEditProd({
              nombre: '', precio: '', stock: '20',
              categoria: (cfg.categorias_lista || categorias.filter(c => c !== 'Todas')).at(0) || 'Hamburguesas',
              turno: 'Ambos', ingredientes: '', imagen_url: '', disponible: true
            })}
          >
            <Text style={styles.textoBoton}>+ AGREGAR NUEVO PLATO</Text>
          </TouchableOpacity>
                                              {editProd && (
            <View style={[styles.tarjetaPedido, { marginTop: 10, borderColor: DORADO }]}>
              <Text style={styles.nombreProducto}>{editProd.id ? 'EDITAR PLATO' : 'NUEVO PLATO'}</Text>
              <TextInput style={styles.campo} placeholder="Nombre del plato" placeholderTextColor="#6B7280" value={editProd.nombre} onChangeText={v => setEditProd({ ...editProd, nombre: v })} />
              <TextInput style={styles.campo} placeholder="Precio (S/)" placeholderTextColor="#6B7280" keyboardType="decimal-pad" value={String(editProd.precio)} onChangeText={v => setEditProd({ ...editProd, precio: v })} />
              <TextInput style={styles.campo} placeholder="Stock disponible" placeholderTextColor="#6B7280" keyboardType="numeric" value={String(editProd.stock)} onChangeText={v => setEditProd({ ...editProd, stock: v })} />
              <TextInput style={styles.campo} placeholder="Ingredientes / descripción" placeholderTextColor="#6B7280" value={editProd.ingredientes} onChangeText={v => setEditProd({ ...editProd, ingredientes: v })} />
              <Text style={{ color: '#9CA3AF', fontSize: 12, marginBottom: 6 }}>Horario / Turno disponible:</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
                {['Día', 'Noche', 'Ambos'].map(t => (
                  <TouchableOpacity
                    key={t}
                    style={[styles.categoria, editProd.turno === t && styles.categoriaActiva, { flex: 1, alignItems: 'center', marginRight: 0 }]}
                    onPress={() => setEditProd({ ...editProd, turno: t })}
                  >
                    <Text style={styles.textoCategoria}>{t === 'Día' ? '☀️ Día' : t === 'Noche' ? '🌙 Noche' : '🕒 Ambos'}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TouchableOpacity style={[styles.boton, { backgroundColor: '#1E293B', marginBottom: 8 }]} onPress={() => manejarSubida(url => setEditProd({ ...editProd, imagen_url: url }))} disabled={subiendoImg}>
                <Text style={styles.textoBoton}>{subiendoImg ? 'SUBIENDO...' : '📷 SUBIR FOTO DESDE GALERÍA'}</Text>
              </TouchableOpacity>
              <TextInput style={styles.campo} placeholder="O pega URL de imagen (opcional)" placeholderTextColor="#6B7280" value={editProd.imagen_url} onChangeText={v => setEditProd({ ...editProd, imagen_url: v })} />
              <Text style={{ color: '#9CA3AF', fontSize: 12, marginBottom: 6 }}>Categoría:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
                {(cfg.categorias_lista || categorias.filter(c => c !== 'Todas')).map(c => (
                  <TouchableOpacity key={c} style={[styles.categoria, editProd.categoria === c && styles.categoriaActiva]} onPress={() => setEditProd({ ...editProd, categoria: c })}>
                    <Text style={styles.textoCategoria}>{c}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <TouchableOpacity style={[styles.boton, { backgroundColor: editProd.disponible ? '#16A34A' : '#374151', marginBottom: 6 }]} onPress={() => setEditProd({ ...editProd, disponible: !editProd.disponible })}>
                <Text style={styles.textoBoton}>{editProd.disponible ? '✅ DISPONIBLE EN MENÚ' : '🚫 AGOTADO / OCULTO'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.boton} onPress={async () => { await guardarProductoAdmin(editProd); setEditProd(null); await cargarTablas(); mostrarAviso('Guardado', 'Plato actualizado.'); }}>
                <Text style={styles.textoBoton}>GUARDAR PLATO</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.boton, styles.botonSecundario]} onPress={() => setEditProd(null)}>
                <Text style={styles.textoBoton}>Cancelar</Text>
              </TouchableOpacity>
            </View>
          )}

          {catalogo.map(p => (
            <View key={p.id} style={styles.producto}>
              <Image source={p.imagen_url && p.imagen_url.includes('http') ? { uri: p.imagen_url } : LOGO} style={styles.fotoProducto} />
              <View style={{ flex: 1 }}>
                <Text style={styles.nombreProducto}>{p.nombre} {!p.disponible ? '(AGOTADO)' : ''}</Text>
                <Text style={styles.descripcionPedido}>{p.categoria} • Turno: {p.turno || 'Ambos'} • Stock: {p.stock ?? 0}</Text>
                <Text style={styles.precioProducto}>S/ {Number(p.precio).toFixed(2)}</Text>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                  <TouchableOpacity style={{ backgroundColor: '#1D4ED8', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }} onPress={() => setEditProd(p)}>
                    <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 11 }}>Editar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={{ backgroundColor: '#991B1B', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }} onPress={() => confirmarEliminar('Eliminar plato', `¿Eliminar "${p.nombre}"?`, () => eliminarProductoAdmin(p.id))}>
                    <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 11 }}>Eliminar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))}
        </View>
      )}
                                                      {(sec === 'promos' || sec === 'ofertas' || sec === 'novedades') && (
        <View>
          <TouchableOpacity
            style={styles.boton}
            onPress={() => setEditPromo({
              titulo: '',
              descripcion: '',
              precio: '0',
              imagen_url: '',
              activa: true,
              tipo: sec === 'ofertas' ? 'oferta' : sec === 'novedades' ? 'novedad' : 'promocion'
            })}
          >
            <Text style={styles.textoBoton}>
              {sec === 'ofertas' ? '+ NUEVA OFERTA' : sec === 'novedades' ? '+ NUEVA NOVEDAD' : '+ NUEVA PROMOCIÓN'}
            </Text>
          </TouchableOpacity>
          {editPromo && (
            <View style={[styles.tarjetaPedido, { marginTop: 10, borderColor: DORADO }]}>
              <TextInput style={styles.campo} placeholder="Título" placeholderTextColor="#6B7280" value={editPromo.titulo} onChangeText={v => setEditPromo({ ...editPromo, titulo: v })} />
              <TextInput style={styles.campo} placeholder="Descripción" placeholderTextColor="#6B7280" value={editPromo.descripcion} onChangeText={v => setEditPromo({ ...editPromo, descripcion: v })} />
              {editPromo.tipo !== 'novedad' && (
                <TextInput style={styles.campo} placeholder="Precio (S/)" placeholderTextColor="#6B7280" keyboardType="decimal-pad" value={String(editPromo.precio)} onChangeText={v => setEditPromo({ ...editPromo, precio: v })} />
              )}
              <TouchableOpacity style={[styles.boton, { backgroundColor: '#1E293B', marginBottom: 8 }]} onPress={() => manejarSubida(url => setEditPromo({ ...editPromo, imagen_url: url }))} disabled={subiendoImg}>
                <Text style={styles.textoBoton}>{subiendoImg ? 'SUBIENDO...' : '📷 SUBIR FOTO DESDE GALERÍA'}</Text>
              </TouchableOpacity>
              <TextInput style={styles.campo} placeholder="O pega URL de imagen (opcional)" placeholderTextColor="#6B7280" value={editPromo.imagen_url} onChangeText={v => setEditPromo({ ...editPromo, imagen_url: v })} />
              <TouchableOpacity style={styles.boton} onPress={async () => { await guardarPromocionAdmin(editPromo); setEditPromo(null); await cargarTablas(); mostrarAviso('Guardado', 'Publicado con éxito.'); }}>
                <Text style={styles.textoBoton}>GUARDAR</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.boton, styles.botonSecundario]} onPress={() => setEditPromo(null)}>
                <Text style={styles.textoBoton}>Cancelar</Text>
              </TouchableOpacity>
            </View>
          )}
          {promos
            .filter(pr => sec === 'novedades' ? pr.tipo === 'novedad' : sec === 'ofertas' ? pr.tipo === 'oferta' : (pr.tipo !== 'oferta' && pr.tipo !== 'novedad'))
            .map(pr => (
              <View key={pr.id} style={styles.tarjetaPedido}>
                <Text style={styles.nombreProducto}>{pr.titulo}</Text>
                <Text style={styles.descripcionPedido}>{pr.descripcion}</Text>
                {pr.tipo !== 'novedad' && <Text style={styles.precioProducto}>S/ {Number(pr.precio).toFixed(2)}</Text>}
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                  <TouchableOpacity style={{ backgroundColor: '#1D4ED8', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }} onPress={() => setEditPromo(pr)}>
                    <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 11 }}>Editar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={{ backgroundColor: '#991B1B', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }} onPress={() => confirmarEliminar('Eliminar', `¿Eliminar "${pr.titulo}"?`, () => eliminarPromocionAdmin(pr.id))}>
                    <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 11 }}>Eliminar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
        </View>
      )}

      {sec === 'puntos' && (() => {
        const ahoraLima = new Date(Date.now() - 5 * 3600 * 1000);
        const inicioHoyUtc = Date.UTC(ahoraLima.getUTCFullYear(), ahoraLima.getUTCMonth(), ahoraLima.getUTCDate()) + 5 * 3600 * 1000;
        const msDia = 24 * 3600 * 1000;
        const inicioAyerUtc = inicioHoyUtc - msDia;
        const diaSem = ahoraLima.getUTCDay() === 0 ? 6 : ahoraLima.getUTCDay() - 1;
        const inicioSemanaUtc = inicioHoyUtc - diaSem * msDia;
        const inicioSemanaPasadaUtc = inicioSemanaUtc - 7 * msDia;
        const inicioMesUtc = Date.UTC(ahoraLima.getUTCFullYear(), ahoraLima.getUTCMonth(), 1) + 5 * 3600 * 1000;
        const inicioMesPasadoUtc = Date.UTC(ahoraLima.getUTCFullYear(), ahoraLima.getUTCMonth() - 1, 1) + 5 * 3600 * 1000;
        const tsC = (c) => new Date(c.creado_en).getTime();

        const cHoy = canjesAdmin.filter(c => tsC(c) >= inicioHoyUtc);
        const cAyer = canjesAdmin.filter(c => tsC(c) >= inicioAyerUtc && tsC(c) < inicioHoyUtc);
        const cEstaSem = canjesAdmin.filter(c => tsC(c) >= inicioSemanaUtc);
        const cSemPas = canjesAdmin.filter(c => tsC(c) >= inicioSemanaPasadaUtc && tsC(c) < inicioSemanaUtc);
        const cEsteMes = canjesAdmin.filter(c => tsC(c) >= inicioMesUtc);
        const cMesPas = canjesAdmin.filter(c => tsC(c) >= inicioMesPasadoUtc && tsC(c) < inicioMesUtc);

        const mapaC = {
          hoy: { titulo: 'Hoy', lista: cHoy },
          ayer: { titulo: 'Ayer', lista: cAyer },
          esta_semana: { titulo: 'Esta semana', lista: cEstaSem },
          semana_pasada: { titulo: 'Semana pasada', lista: cSemPas },
          este_mes: { titulo: 'Este mes', lista: cEsteMes },
          mes_pasado: { titulo: 'Mes pasado', lista: cMesPas }
        };
        const infoC = mapaC[periodoCanje] || mapaC.hoy;

        const marcarCanjeEntregado = async (canjeId) => {
          try {
            const sbUrl = 'https://pripxtsriyxhafevokjg.supabase.co/rest/v1';
            const sbKey = 'sb_publishable_ShY2V3Oh7gB4ZHSBzI5o_Q_GSMxzmds';
            await fetch(`${sbUrl}/canjes?id=eq.${canjeId}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json', apikey: sbKey, Authorization: `Bearer ${sbKey}`, Prefer: 'return=minimal' },
              body: JSON.stringify({ estado: 'Entregado' })
            });
            await cargarTablas();
            mostrarAviso('✅ Canje entregado', 'El premio fue marcado como entregado al cliente.');
          } catch (e) { mostrarAviso('Error', e.message); }
        };

        return (
          <View>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
              <TouchableOpacity onPress={() => setSubTabPremios('canjes')} style={[styles.boton, { flex: 1, marginTop: 0, backgroundColor: subTabPremios === 'canjes' ? ROJO : TARJETA, borderWidth: 1, borderColor: subTabPremios === 'canjes' ? ROJO : BORDE }]}>
                <Text style={styles.textoBoton}>🎁 CANJES ({canjesPendientes.length} pend.)</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setSubTabPremios('catalogo')} style={[styles.boton, { flex: 1, marginTop: 0, backgroundColor: subTabPremios === 'catalogo' ? ROJO : TARJETA, borderWidth: 1, borderColor: subTabPremios === 'catalogo' ? ROJO : BORDE }]}>
                <Text style={styles.textoBoton}>🏆 CREAR PREMIOS</Text>
              </TouchableOpacity>
            </View>
                                        {subTabPremios === 'canjes' ? (
              <View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                  {[
                    { id: 'hoy', titulo: 'Hoy (se renueva c/día)', cant: cHoy.length },
                    { id: 'ayer', titulo: 'Ayer', cant: cAyer.length },
                    { id: 'esta_semana', titulo: 'Esta semana', cant: cEstaSem.length },
                    { id: 'semana_pasada', titulo: 'Semana pasada', cant: cSemPas.length },
                    { id: 'este_mes', titulo: 'Este mes', cant: cEsteMes.length },
                    { id: 'mes_pasado', titulo: 'Mes pasado', cant: cMesPas.length }
                  ].map(item => (
                    <TouchableOpacity key={item.id} onPress={() => setPeriodoCanje(item.id)} style={{ width: '48%', backgroundColor: periodoCanje === item.id ? '#1E1A10' : TARJETA, borderWidth: 1.5, borderColor: periodoCanje === item.id ? DORADO : BORDE, borderRadius: 12, padding: 10 }}>
                      <Text style={{ color: '#9CA3AF', fontSize: 11, fontWeight: '800' }}>{item.titulo}</Text>
                      <Text style={{ color: DORADO, fontSize: 18, fontWeight: '900', marginTop: 2 }}>{item.cant} canjes</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={styles.titulo}>CANJES: {infoC.titulo.toUpperCase()} ({infoC.lista.length})</Text>
                {infoC.lista.length === 0 ? (
                  <View style={styles.tarjetaVacia}><Text style={styles.textoVacio}>No hay canjes registrados en este periodo.</Text></View>
                ) : (
                  infoC.lista.map(cj => {
                    const cliObj = clientes.find(x => x.id === cj.cliente_id) || {};
                    const recObj = recompensas.find(x => x.id === cj.recompensa_id) || {};
                    const pend = cj.estado === 'Pendiente' || cj.estado === 'Solicitado';
                    return (
                      <View key={cj.id} style={[styles.tarjetaPedido, { borderColor: pend ? DORADO : '#16A34A' }]}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                          <Text style={styles.nombreProducto}>{recObj.titulo || cj.nombre_recompensa || 'Premio canjeado'}</Text>
                          <View style={{ backgroundColor: pend ? '#991B1B' : '#16A34A', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
                            <Text style={{ color: '#FFF', fontSize: 10, fontWeight: '900' }}>{cj.estado}</Text>
                          </View>
                        </View>
                        <Text style={styles.descripcionPedido}>Cliente: {cliObj.nombre_completo || 'Cliente'} • Tel: {cliObj.telefono || ''}</Text>
                        <Text style={styles.descripcionPedido}>Código: {cj.codigo_canje || 'N/A'} • Puntos: -{cj.puntos_usados || recObj.puntos_requeridos || 0} pts</Text>
                        <Text style={styles.descripcionPedido}>{new Date(cj.creado_en).toLocaleString()}</Text>
                        {pend && (
                          <TouchableOpacity style={[styles.boton, { backgroundColor: '#16A34A', marginTop: 8 }]} onPress={() => marcarCanjeEntregado(cj.id)}>
                            <Text style={styles.textoBoton}>✅ ENTREGAR PREMIO AL CLIENTE</Text>
                          </TouchableOpacity>
                   )}
                  </View>
                                         );
                    })
                  )}
              </View>
    ) : (
    
              <View>
                <TouchableOpacity style={styles.boton} onPress={() => setEditRec({ titulo: '', descripcion: '', puntos_requeridos: '500', stock: '10', imagen_url: '', activa: true })}>
                  <Text style={styles.textoBoton}>+ NUEVO PREMIO CANJEABLE</Text>
                </TouchableOpacity>
                {editRec && (
                  <View style={[styles.tarjetaPedido, { marginTop: 10, borderColor: DORADO }]}>
                    <TextInput style={styles.campo} placeholder="Nombre del premio" placeholderTextColor="#6B7280" value={editRec.titulo} onChangeText={v => setEditRec({ ...editRec, titulo: v })} />
                    <TextInput style={styles.campo} placeholder="Descripción" placeholderTextColor="#6B7280" value={editRec.descripcion} onChangeText={v => setEditRec({ ...editRec, descripcion: v })} />
                    <TextInput style={styles.campo} placeholder="Puntos requeridos" placeholderTextColor="#6B7280" keyboardType="numeric" value={String(editRec.puntos_requeridos)} onChangeText={v => setEditRec({ ...editRec, puntos_requeridos: v })} />
                    <TouchableOpacity style={[styles.boton, { backgroundColor: '#1E293B', marginBottom: 8 }]} onPress={() => manejarSubida(url => setEditRec({ ...editRec, imagen_url: url }))} disabled={subiendoImg}>
                      <Text style={styles.textoBoton}>{subiendoImg ? 'SUBIENDO...' : '📷 SUBIR FOTO DESDE GALERÍA'}</Text>
                    </TouchableOpacity>
                    <TextInput style={styles.campo} placeholder="O pega URL de imagen (opcional)" placeholderTextColor="#6B7280" value={editRec.imagen_url} onChangeText={v => setEditRec({ ...editRec, imagen_url: v })} />
                    <TouchableOpacity style={styles.boton} onPress={async () => { await guardarRecompensaAdmin(editRec); setEditRec(null); await cargarTablas(); mostrarAviso('Guardado', 'Recompensa actualizada.'); }}>
                      <Text style={styles.textoBoton}>GUARDAR PREMIO</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.boton, styles.botonSecundario]} onPress={() => setEditRec(null)}>
                      <Text style={styles.textoBotonSecundario}>Cancelar</Text>
                    </TouchableOpacity>
                  </View>
                )}
                {recompensas.map(r => (
                  <View key={r.id} style={styles.tarjetaPedido}>
                    <Text style={styles.nombreProducto}>{r.titulo}</Text>
                    <Text style={[styles.precioProducto, { color: DORADO }]}>{r.puntos_requeridos} puntos</Text>
                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                      <TouchableOpacity style={{ backgroundColor: '#1D4ED8', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }} onPress={() => setEditRec(r)}>
                        <Text style={{ color: '#FFF', fontSize: 11 }}>Editar</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={{ backgroundColor: '#991B1B', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }} onPress={() => confirmarEliminar('Eliminar premio', `¿Eliminar "${r.titulo}"?`, () => eliminarRecompensaAdmin(r.id))}>
                        <Text style={{ color: '#FFF', fontSize: 11 }}>Eliminar</Text>
                      </TouchableOpacity>
                    </View>
                ))}
                            </View>
            )}
          </View>
        );
      })()}
        
      {sec === 'riders' && (
        <View>
          <View style={styles.tarjetaPedido}>
            <Text style={styles.nombreProducto}>REGISTRAR NUEVO MOTORIZADO</Text>
            <TextInput style={styles.campo} placeholder="Nombre completo" placeholderTextColor="#6B7280" value={nuevoRider.nombre_completo} onChangeText={v => setNuevoRider({ ...nuevoRider, nombre_completo: v })} />
            <TextInput style={styles.campo} placeholder="Teléfono" placeholderTextColor="#6B7280" keyboardType="phone-pad" value={nuevoRider.telefono} onChangeText={v => setNuevoRider({ ...nuevoRider, telefono: v })} />
            <TextInput style={styles.campo} placeholder="Contraseña de acceso" placeholderTextColor="#6B7280" value={nuevoRider.password} onChangeText={v => setNuevoRider({ ...nuevoRider, password: v })} />
            <TextInput style={styles.campo} placeholder="Horario asignado" placeholderTextColor="#6B7280" value={nuevoRider.direccion_predeterminada} onChangeText={v => setNuevoRider({ ...nuevoRider, direccion_predeterminada: v })} />
            <TouchableOpacity style={styles.boton} onPress={async () => { try { await crearMotorizadoAdmin(nuevoRider); setNuevoRider({ nombre_completo: '', telefono: '', password: '', direccion_predeterminada: 'Lun a Dom: 12:00 pm - 10:00 pm' }); await cargarTablas(); mostrarAviso('Registrado', 'Motorizado creado.'); } catch (e) { mostrarAviso('Error', e.message); } }}>
              <Text style={styles.textoBoton}>CREAR MOTORIZADO</Text>
            </TouchableOpacity>
          </View>
          {riders.map(r => (
            <View key={r.id} style={styles.tarjetaPedido}>
              <Text style={styles.nombreProducto}>{r.nombre_completo}</Text>
              <Text style={styles.descripcionPedido}>Tel: {r.telefono} • Clave: {r.password_hash}</Text>
              <TextInput style={[styles.campo, { marginTop: 8 }]} value={horariosEdit[r.id] !== undefined ? horariosEdit[r.id] : (r.direccion_predeterminada || '')} onChangeText={v => setHorariosEdit({ ...horariosEdit, [r.id]: v })} />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity style={[styles.boton, { flex: 1, backgroundColor: '#16A34A' }]} onPress={async () => { await actualizarHorarioRiderAdmin(r.id, horariosEdit[r.id] ?? r.direccion_predeterminada); await cargarTablas(); mostrarAviso('Guardado', 'Horario actualizado.'); }}>
                  <Text style={styles.textoBoton}>Guardar horario</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.boton, { backgroundColor: '#991B1B', paddingHorizontal: 14 }]} onPress={() => confirmarEliminar('Eliminar motorizado', `¿Eliminar a ${r.nombre_completo}?`, () => eliminarMotorizadoAdmin(r.id))}>
                  <Text style={styles.textoBoton}>Eliminar</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      )}
                                                                                                                                        {sec === 'clientes' && (
        <View>
          <TextInput style={styles.campo} placeholder="Buscar cliente por nombre o teléfono..." placeholderTextColor="#6B7280" value={busqCli} onChangeText={setBusqCli} />
          {clientes.filter(c => (c.nombre_completo || '').toLowerCase().includes(busqCli.toLowerCase()) || (c.telefono || '').includes(busqCli)).map(c => (
            <View key={c.id} style={styles.tarjetaPedido}>
              <Text style={styles.nombreProducto}>{c.nombre_completo}</Text>
              <Text style={styles.descripcionPedido}>Tel: {c.telefono} • Puntos: {c.puntos || 0}</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                <TextInput style={[styles.campo, { flex: 1, marginBottom: 0 }]} placeholder="Nueva contraseña..." placeholderTextColor="#6B7280" value={clavesNuevas[c.id] || ''} onChangeText={v => setClavesNuevas({ ...clavesNuevas, [c.id]: v })} />
                <TouchableOpacity style={[styles.boton, { marginTop: 0, paddingHorizontal: 14 }]} onPress={async () => { if (!clavesNuevas[c.id] || clavesNuevas[c.id].length < 4) return mostrarAviso('Clave corta', 'Mínimo 4 caracteres.'); await cambiarClaveClienteAdmin(c.id, clavesNuevas[c.id].trim()); setClavesNuevas({ ...clavesNuevas, [c.id]: '' }); mostrarAviso('Actualizada', 'Contraseña cambiada con éxito.'); }}>
                  <Text style={styles.textoBoton}>Cambiar</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      )}

      {sec === 'pagos' && (
        <View style={styles.tarjetaPedido}>
          <Text style={styles.nombreProducto}>CUENTAS Y QR DE PAGO</Text>
          <TextInput style={styles.campo} placeholder="Nombre del titular" placeholderTextColor="#6B7280" value={cfg.titularLimpio} onChangeText={v => setCfg({ ...cfg, titularLimpio: v })} />
          <TouchableOpacity style={[styles.boton, { backgroundColor: '#742284', marginBottom: 8 }]} onPress={() => manejarSubida(url => setCfg({ ...cfg, qr_yape: url }))} disabled={subiendoImg}>
            <Text style={styles.textoBoton}>SUBIR QR YAPE DESDE GALERÍA</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.boton, { backgroundColor: '#00D2E3', marginBottom: 8 }]} onPress={() => manejarSubida(url => setCfg({ ...cfg, qr_plin: url }))} disabled={subiendoImg}>
            <Text style={styles.textoBoton}>SUBIR QR PLIN DESDE GALERÍA</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.boton} onPress={async () => { await guardarConfigPagos(cfg); mostrarAviso('Guardado', 'Métodos de pago actualizados.'); }}>
            <Text style={styles.textoBoton}>GUARDAR MÉTODOS DE PAGO</Text>
          </TouchableOpacity>
        </View>                                                 )}

      {sec === 'config' && (
        <View style={styles.tarjetaPedido}>
          <Text style={styles.nombreProducto}>ESTADO Y HORARIO DEL LOCAL</Text>
          <TouchableOpacity
            style={[styles.boton, { backgroundColor: cfg.local_cerrado ? '#991B1B' : '#16A34A', marginBottom: 12 }]}
            onPress={async () => {
              try {
                const nuevoEstadoCerrado = !cfg.local_cerrado;
                const cfgActualizada = { ...cfg, local_cerrado: nuevoEstadoCerrado };
                setCfg(cfgActualizada);
                await guardarConfigPagos(cfgActualizada);
                await recargar();
                mostrarAviso(
                  nuevoEstadoCerrado ? '🔴 Local cerrado manualmente' : '🟢 Local abierto',
                  nuevoEstadoCerrado
                    ? 'Aunque esté dentro del horario, los clientes verán el local CERRADO en tiempo real hasta que vuelvas a abrirlo.'
                    : 'El local quedó ABIERTO y recibiendo pedidos según tu horario configurado.'
                );
              } catch (e) { mostrarAviso('Error al guardar', e.message); }
            }}
          >
            <Text style={styles.textoBoton}>
              {cfg.local_cerrado ? '🔴 LOCAL CERRADO (TOCA PARA ABRIR)' : '🟢 LOCAL ABIERTO (TOCA PARA CERRAR)'}
            </Text>
          </TouchableOpacity>

          <Text style={{ color: DORADO, fontSize: 12, fontWeight: '800', marginBottom: 6 }}>
            Horario general del local (Formato 12h AM/PM, ej. 12:00 PM y 11:00 PM):
          </Text>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#9CA3AF', fontSize: 11, marginBottom: 4 }}>Hora apertura:</Text>
              <TextInput
                style={[styles.campo, { marginBottom: 0 }]}
                placeholder="12:00 PM"
                placeholderTextColor="#6B7280"
                value={cfg.hora_apertura !== undefined ? String(cfg.hora_apertura) : ''}
                onChangeText={v => setCfg({ ...cfg, hora_apertura: v })}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#9CA3AF', fontSize: 11, marginBottom: 4 }}>Hora cierre:</Text>
              <TextInput
                style={[styles.campo, { marginBottom: 0 }]}
                placeholder="11:00 PM"
                placeholderTextColor="#6B7280"
                value={cfg.hora_cierre !== undefined ? String(cfg.hora_cierre) : ''}
                onChangeText={v => setCfg({ ...cfg, hora_cierre: v })}
              />
            </View>
          </View>

          <Text style={{ color: DORADO, fontSize: 12, fontWeight: '800', marginBottom: 6 }}>
            ☀️ Turno Día (Apertura y Cierre — ej. 06:00 AM y 12:00 PM):
          </Text>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#9CA3AF', fontSize: 11, marginBottom: 4 }}>Apertura Día:</Text>
              <TextInput
                style={[styles.campo, { marginBottom: 0 }]}
                placeholder="06:00 AM"
                placeholderTextColor="#6B7280"
                value={cfg.turno_dia_apertura !== undefined ? String(cfg.turno_dia_apertura) : ''}
                onChangeText={v => setCfg({ ...cfg, turno_dia_apertura: v })}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#9CA3AF', fontSize: 11, marginBottom: 4 }}>Cierre Día:</Text>
              <TextInput
                style={[styles.campo, { marginBottom: 0 }]}
                placeholder="12:00 PM"
                placeholderTextColor="#6B7280"
                value={cfg.turno_dia_cierre !== undefined ? String(cfg.turno_dia_cierre) : ''}
                onChangeText={v => setCfg({ ...cfg, turno_dia_cierre: v })}
              />
            </View>
          </View>

          <Text style={{ color: DORADO, fontSize: 12, fontWeight: '800', marginBottom: 6 }}>
            🌙 Turno Noche (Apertura y Cierre — ej. 07:00 PM y 12:00 AM):
          </Text>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#9CA3AF', fontSize: 11, marginBottom: 4 }}>Apertura Noche:</Text>
              <TextInput
                style={[styles.campo, { marginBottom: 0 }]}
                placeholder="07:00 PM"
                placeholderTextColor="#6B7280"
                value={cfg.turno_noche_apertura !== undefined ? String(cfg.turno_noche_apertura) : ''}
                onChangeText={v => setCfg({ ...cfg, turno_noche_apertura: v })}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#9CA3AF', fontSize: 11, marginBottom: 4 }}>Cierre Noche:</Text>
              <TextInput
                style={[styles.campo, { marginBottom: 0 }]}
                placeholder="12:00 AM"
                placeholderTextColor="#6B7280"
                value={cfg.turno_noche_cierre !== undefined ? String(cfg.turno_noche_cierre) : ''}
                onChangeText={v => setCfg({ ...cfg, turno_noche_cierre: v })}
              />
            </View>
          </View>

          <Text style={styles.nombreProducto}>UBICACIÓN, TARIFAS Y BONO REPARTIDOR</Text>
          <TouchableOpacity style={[styles.boton, { backgroundColor: '#0284C7', marginBottom: 8 }]} onPress={capturarGpsLocal}>
            <Text style={styles.textoBoton}>📍 USAR MI UBICACIÓN ACTUAL COMO LOCAL</Text>
          </TouchableOpacity>
          <TextInput style={styles.campo} placeholder="Latitud local" placeholderTextColor="#6B7280" value={cfg.local_lat !== undefined ? String(cfg.local_lat) : ''} onChangeText={v => setCfg({ ...cfg, local_lat: v })} />
          <TextInput style={styles.campo} placeholder="Longitud local" placeholderTextColor="#6B7280" value={cfg.local_lng !== undefined ? String(cfg.local_lng) : ''} onChangeText={v => setCfg({ ...cfg, local_lng: v })} />
          <TextInput style={styles.campo} placeholder="Tarifa base delivery (S/)" placeholderTextColor="#6B7280" keyboardType="decimal-pad" value={cfg.tarifa_base !== undefined ? String(cfg.tarifa_base) : ''} onChangeText={v => setCfg({ ...cfg, tarifa_base: v })} />
          <TextInput style={styles.campo} placeholder="Costo por kilómetro adicional (S/)" placeholderTextColor="#6B7280" keyboardType="decimal-pad" value={cfg.tarifa_km !== undefined ? String(cfg.tarifa_km) : ''} onChangeText={v => setCfg({ ...cfg, tarifa_km: v })} />
          <Text style={{ color: DORADO, fontSize: 12, fontWeight: '800', marginTop: 4, marginBottom: 4 }}>Puntos regalo al repartidor (ej. 10):</Text>
          <TextInput style={styles.campo} placeholder="Puntos regalo al repartidor (ej. 10)" placeholderTextColor="#6B7280" keyboardType="numeric" value={cfg.puntos_rider !== undefined ? String(cfg.puntos_rider) : ''} onChangeText={v => setCfg({ ...cfg, puntos_rider: v })} />
          <TouchableOpacity
            style={styles.boton}
            onPress={async () => {
              try {
                await guardarConfigPagos(cfg);
                await recargar();
                mostrarAviso('✅ Configuración guardada', 'El horario del local, turnos Día/Noche y tarifas se actualizaron en tiempo real.');
              } catch (e) { mostrarAviso('Error al guardar', e.message); }
            }}
          >
            <Text style={styles.textoBoton}>GUARDAR CONFIGURACIÓN DEL NEGOCIO</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}
