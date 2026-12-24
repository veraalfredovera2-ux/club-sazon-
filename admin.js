import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, TextInput, ScrollView, Image, Alert, ActivityIndicator, Linking, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { styles, DORADO, ROJO, FONDO, TARJETA, BORDE } from './estilos';
import {
  categorias, obtenerCatalogo, obtenerPromociones, obtenerRecompensas,
  obtenerConfigPagos, guardarConfigPagos, guardarPlatoAdmin, eliminarPlatoAdmin,
  guardarPromoAdmin, eliminarPromoAdmin, guardarRecompensaAdmin, eliminarRecompensaAdmin,
  cambiarEstadoPedido, eliminarPedidoAdmin, subirImagenStorage,
  obtenerMotorizados, crearMotorizadoAdmin, actualizarHorarioMotorizado,
  actualizarSucursalAdmin, obtenerClientesAdmin, cambiarClaveClienteAdmin, eliminarUsuarioAdmin,
  recargarPuntosClienteAdmin, eliminarHistorialClienteAdmin, liquidarCajaRiderAdmin, SUPABASE_URL, SUPABASE_KEY, cargarSucursales, crearSucursalAdmin, eliminarSucursalAdmin, asignarSucursalUsuarioAdmin
} from './servicios';
import { seleccionarImagenGaleria } from './avisos';
import * as PushMod from './push';
import AsyncStorage from '@react-native-async-storage/async-storage';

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
    personal: 'people-circle-outline',
    salir: 'log-out-outline'
  };
    return <Ionicons name={mapaIconos[tipo] || 'apps-outline'} size={24} color={ROJO} />;
}

  export function VistaAdmin({ pedidos: pedidosProp, recargar, cerrarSesion, sucursalTablet = null }) {
    const [pedidosLocales, setPedidosLocales] = useState([]);
  const pedidos = (Array.isArray(pedidosProp) && pedidosProp.length > 0) ? pedidosProp : pedidosLocales;
  const [sec, setSec] = useState(sucursalTablet ? 'pedidos' : 'inicio');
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
  const [nuevoRider, setNuevoRider] = useState({ nombre_completo: '', telefono: '', password: '', direccion_predeterminada: 'Lun a Dom: 12:00 pm - 10:00 pm' });
  const [nuevaCatTexto, setNuevaCatTexto] = useState('');
    const [mostrarFormSucursal, setMostrarFormSucursal] = useState(false);
  const [sucursalDetalle, setSucursalDetalle] = useState(null);
  const [vistaCarteraSuc, setVistaCarteraSuc] = useState('resumen');
  const [filtroTransSuc, setFiltroTransSuc] = useState('todos');
  const [editandoSucursal, setEditandoSucursal] = useState(null);
  const [sucursalFiltroPed, setSucursalFiltroPed] = useState(sucursalTablet ? String(sucursalTablet.id) : 'todas');
  const [sucursalHistorial, setSucursalHistorial] = useState('todas');
  const [busquedaHistorial, setBusquedaHistorial] = useState('');
  const [metodoHistorial, setMetodoHistorial] = useState('todos');
    const MONEDA_SIMBOLO = 'S/';
  const [personalLista, setPersonalLista] = useState([]);
  const [movsPersonal, setMovsPersonal] = useState([]);
  const [sucursalPersonal, setSucursalPersonal] = useState('todas');
  const [modalMovPersonal, setModalMovPersonal] = useState(null);
  const [modalConfigPersonal, setModalConfigPersonal] = useState(null);
    const [modalFormTrabajador, setModalFormTrabajador] = useState(null);
    const [historialAbierto, setHistorialAbierto] = useState({});
    const [modalCapturaUrl, setModalCapturaUrl] = useState(null);
    const [comisionesActivas, setComisionesActivas] = useState({});
  const [vistaHistorial, setVistaHistorial] = useState('ventas');
  const [cargandoSwitchCom, setCargandoSwitchCom] = useState(null);
    const [sucursalCierre, setSucursalCierre] = useState('1');
  const [modalCierreCaja, setModalCierreCaja] = useState(false);
  const [efectivoContado, setEfectivoContado] = useState('');
  const [observacionCierre, setObservacionCierre] = useState('');
  const [cargandoCierre, setCargandoCierre] = useState(false);
  const [fechaCierre, setFechaCierre] = useState(new Date().toISOString().split('T')[0]);
  const [historialCierres, setHistorialCierres] = useState([]);
    const [montoInicial, setMontoInicial] = useState('0');
  const [guardandoCierre, setGuardandoCierre] = useState(false);
  const [cierreGuardadoHoy, setCierreGuardadoHoy] = useState(null);
  const [observacionesCierre, setObservacionesCierre] = useState('');
  const [cajerosSucursal, setCajerosSucursal] = useState([]);
    const [nuevoCajero, setNuevoCajero] = useState({ nombre: '', usuario: '', password: '', turno_nombre: 'Turno Día', turno_horario: '8:00am a 2:00pm' });
  const [editandoCajeroId, setEditandoCajeroId] = useState(null);
  const [cierresHistorial, setCierresHistorial] = useState([]);
  const [verHistorialCierres, setVerHistorialCierres] = useState(false);
  const [sucursalFiltroCierres, setSucursalFiltroCierres] = useState('todas');
  const [cierreExpandidoId, setCierreExpandidoId] = useState(null);
    const [entregaRiderInput, setEntregaRiderInput] = useState({});
  const [ridersRendidosTurno, setRidersRendidosTurno] = useState({});
  const [verRendicionRiders, setVerRendicionRiders] = useState(true);
const [busqRiderCaja, setBusqRiderCaja] = useState('');
    const [posCarrito, setPosCarrito] = useState({});
  const [posBusq, setPosBusq] = useState('');
  const [posModalidad, setPosModalidad] = useState('Mesa / Salón');
  const [posMesa, setPosMesa] = useState('');
  const [posCliente, setPosCliente] = useState('');
  const [posMetodoPago, setPosMetodoPago] = useState('Efectivo');
      const [posEnviando, setPosEnviando] = useState(false);
    const [productosPos, setProductosPos] = useState([]);
      const [retirosJefeTurno, setRetirosJefeTurno] = useState([]);
  const [retiroJefeMonto, setRetiroJefeMonto] = useState('');
  const [retiroJefeMotivo, setRetiroJefeMotivo] = useState('');
    
  const cargarCajerosYCierres = async () => {
    try {
      const [rCaj, rCierres] = await Promise.all([
        fetch(`${SUPABASE_URL}/rest/v1/cajeros_sucursal?order=id.asc`, { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } }),
        fetch(`${SUPABASE_URL}/rest/v1/cierres_caja?order=id.desc&limit=50`, { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } })
      ]);
      const lCaj = await rCaj.json();
      const lCier = await rCierres.json();
      if (Array.isArray(lCaj)) setCajerosSucursal(lCaj);
      if (Array.isArray(lCier)) setCierresHistorial(lCier);
            const rPrPos = await fetch(`${SUPABASE_URL}/rest/v1/productos?order=nombre.asc`, { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } });
      const lPrPos = await rPrPos.json();
      if (Array.isArray(lPrPos)) setProductosPos(lPrPos);
    } catch (e) {}
  };

  useEffect(() => { cargarCajerosYCierres(); }, []);

  useEffect(() => {
    const cargarDatosCierre = async () => {
      try {
        const [rMovs, rCierres] = await Promise.all([
          fetch(`${SUPABASE_URL}/rest/v1/movimientos_personal?select=*`, {
            headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
          }),
          fetch(`${SUPABASE_URL}/rest/v1/cierres_caja?sucursal_id=eq.${sucursalCierre}&fecha=eq.${fechaCierre}`, {
            headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
          })
        ]);
        const dMovs = await rMovs.json();
        const dCierres = await rCierres.json();
        if (Array.isArray(dMovs)) setMovsPersonal(dMovs);
                  if (Array.isArray(dCierres) && dCierres.length > 0) {
            setCierreGuardadoHoy(null);
            setMontoInicial('0');
            setEfectivoContado('');
            setObservacionesCierre('');
          } else {
            setCierreGuardadoHoy(null);
          }
        
      } catch (e) {}
    };
    cargarDatosCierre();
  }, [sucursalCierre, fechaCierre]);

  const toggleComisionesDelivery = async (sucId, activo) => {
    setCargandoSwitchCom(sucId);
    try {
      await fetch(`${SUPABASE_URL}/rest/v1/sucursales?id=eq.${sucId}`, {
        method: 'PATCH',
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ comisiones_delivery: activo })
      });
      setComisionesActivas((prev) => ({ ...prev, [sucId]: activo }));
    } catch (e) {} finally {
      setCargandoSwitchCom(null);
    }
  };
    useEffect(() => {
    if (sucursalTablet?.id) {
      setSucursalFiltroPed(String(sucursalTablet.id));
      setSucursalCierre(String(sucursalTablet.id));
      setVistaHistorial('cierre');
      return;
    }
    AsyncStorage.getItem('cs_admin_sucursal_ped')
      .then(val => { if (val) setSucursalFiltroPed(val); })
      .catch(() => {});
  }, [sucursalTablet?.id]);
  
  const cambiarSucursalFiltroPed = (idSuc) => {
    setSucursalFiltroPed(idSuc);
    AsyncStorage.setItem('cs_admin_sucursal_ped', String(idSuc)).catch(() => {});
  };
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
  // === ESTADOS MÓDULO COSTOS Y RECETAS ===
  const [tabCostos, setTabCostos] = useState('recetas'); // 'insumos' | 'recetas' | 'config'
  const [listaInsumos, setListaInsumos] = useState([]);
  const [listaRecetas, setListaRecetas] = useState([]);
  const [configCostos, setConfigCostos] = useState({ porcentaje_gastos_fijos: 20, porcentaje_ganancia_deseada: 35 });

  // Form nuevo insumo
  const [insNombre, setInsNombre] = useState('');
  const [insUnidad, setInsUnidad] = useState('kg'); // 'kg' | 'lt' | 'unidad'
  const [insCantidad, setInsCantidad] = useState('');
  const [insPrecio, setInsPrecio] = useState('');
  const [insMerma, setInsMerma] = useState('0');
    const [insEditandoId, setInsEditandoId] = useState(null);
    const scrollCostosRef = useRef(null);
  // Tabla Excel de receta por plato
  const [prodSeleccionadoCostos, setProdSeleccionadoCostos] = useState('');
  const [busquedaInsumoRec, setBusquedaInsumoRec] = useState('');
  const [cantidadesExcel, setCantidadesExcel] = useState({}); // { [insumoId]: '20' }
  const [deliveryExcel, setDeliveryExcel] = useState({}); // { [insumoId]: true/false }
  const [guardandoRecetaExcel, setGuardandoRecetaExcel] = useState(false);
  
  // Rellena las casillas de la tabla automáticamente al elegir un plato
  useEffect(() => {
    if (!prodSeleccionadoCostos) return;
    const cants = {};
    const delivs = {};
    listaRecetas
      .filter((r) => String(r.producto_id) === String(prodSeleccionadoCostos))
      .forEach((r) => {
        cants[String(r.insumo_id)] = String(r.cantidad_usada);
        delivs[String(r.insumo_id)] = Boolean(r.solo_delivery);
      });
    setCantidadesExcel(cants);
    setDeliveryExcel(delivs);
  }, [prodSeleccionadoCostos, listaRecetas]);

  const cargarDatosCostos = async () => {
    const hdrs = { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` };
    try {
      const [rIns, rRec, rCfg] = await Promise.all([
        fetch(`${SUPABASE_URL}/rest/v1/insumos?order=nombre.asc`, { headers: hdrs }).then((r) => r.json()),
        fetch(`${SUPABASE_URL}/rest/v1/producto_recetas`, { headers: hdrs }).then((r) => r.json()),
        fetch(`${SUPABASE_URL}/rest/v1/config_costos?id=eq.1`, { headers: hdrs }).then((r) => r.json())
      ]);
      if (Array.isArray(rIns)) setListaInsumos(rIns);
      if (Array.isArray(rRec)) setListaRecetas(rRec);
      if (Array.isArray(rCfg) && rCfg[0]) setConfigCostos(rCfg[0]);
    } catch (e) {}
  };

  useEffect(() => {
    if (sec === 'costos') cargarDatosCostos();
  }, [sec]);

  // Calcula el costo por 1 gramo, 1 mililitro o 1 unidad (incluyendo merma)
  const costoUnitarioBase = (ins) => {
    if (!ins || Number(ins.cantidad_compra) <= 0) return 0;
    const factorBase = ins.unidad_compra === 'unidad' ? 1 : 1000; // kg->1000g, lt->1000ml
    const totalUnidades = Number(ins.cantidad_compra) * factorBase;
    const merma = Math.min(Number(ins.porcentaje_merma || 0), 90) / 100;
    const unidadesUtiles = totalUnidades * (1 - merma);
    return unidadesUtiles > 0 ? Number(ins.precio_compra) / unidadesUtiles : 0;
  };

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
    const nuevos = lista.filter(p => {
      if (idsConocidosRef.current.has(p.id)) return false;
      if (p.estado !== 'Pendiente') return false;
      if (sucursalFiltroPed !== 'todas') {
        const sucId = String(p.sucursal_id ?? p.sucursal ?? '1');
        if (sucId !== String(sucursalFiltroPed)) return false;
      }
      return true;
    });
    lista.forEach(p => idsConocidosRef.current.add(p.id));
    if (nuevos.length > 0 && sonidoActivo) {
      if (PushMod.sonarAlertaPedido) PushMod.sonarAlertaPedido();
      else if (PushMod.reproducirTimbreAlerta) PushMod.reproducirTimbreAlerta();
      if (PushMod.mostrarNotificacionLocalNativa) {
        const sucObj = sucursalesAdmin.find(s => String(s.id) === String(nuevos[0].sucursal_id ?? nuevos[0].sucursal ?? '1'));
        const sucNombre = sucObj ? ` (${sucObj.nombre})` : '';
        PushMod.mostrarNotificacionLocalNativa(
          `Nuevo pedido en Club Sazón${sucNombre}!`,
          `Pedido #${nuevos[0].numero_pedido} por S/ ${(Number(nuevos[0].total || 0)).toFixed(2)}`
        );
      }
    }
  }, [pedidos, sonidoActivo, sucursalFiltroPed, sucursalesAdmin]);

    async function cargarTablas() {
    try {
      const hdrs = { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` };
      const [c, pr, rec, cPagos, rds, clis, cjsRes, persRes, movsRes] = await Promise.all([
        obtenerCatalogo(false), obtenerPromociones(false), obtenerRecompensas(false),
        obtenerConfigPagos(), obtenerMotorizados(), obtenerClientesAdmin(),
        fetch(`${SUPABASE_URL}/rest/v1/canjes?select=*&order=creado_en.desc&limit=100`, { headers: hdrs, cache: 'no-store' }).then(r => r.json()).catch(() => []),
        fetch(`${SUPABASE_URL}/rest/v1/perfiles?select=*&rol=neq.cliente&order=nombre_completo.asc`, { headers: hdrs, cache: 'no-store' }).then(r => r.json()).catch(() => []),
        fetch(`${SUPABASE_URL}/rest/v1/movimientos_personal?select=*&order=creado_en.desc&limit=300`, { headers: hdrs, cache: 'no-store' }).then(r => r.json()).catch(() => [])
      ]);
      setCatalogo(c); setPromos(pr); setRecompensas(rec);
      setRiders(rds); setClientes(clis);
      setCanjesAdmin(Array.isArray(cjsRes) ? cjsRes : []);
      setPersonalLista(Array.isArray(persRes) ? persRes : []);
      setMovsPersonal(Array.isArray(movsRes) ? movsRes : []);
      if (cPagos) setCfg(prev => ({ ...prev, ...cPagos }));
      cargarSucursales().then(s => setSucursalesAdmin(Array.isArray(s) ? s : [])).catch(() => setSucursalesAdmin([]));
            const rPedsDirect = await fetch(`${SUPABASE_URL}/rest/v1/pedidos?order=id.desc&limit=300`, { headers: hdrs, cache: 'no-store' });
      const dPedsDirect = await rPedsDirect.json();
      if (Array.isArray(dPedsDirect)) setPedidosLocales(dPedsDirect);
      
    } catch (e) {}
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
  
      const pedidosFiltradosSuc = (pedidos || []).filter(p => {
    if (sucursalFiltroPed === 'todas') return true;
    return String(p.sucursal_id ?? p.sucursal ?? '1') === String(sucursalFiltroPed);
  });

  const hoy = new Date().toDateString();
  const pedidosHoy = pedidosFiltradosSuc.filter(p => new Date(p.creado_en).toDateString() === hoy && p.estado !== 'Cancelado');
  const ventasHoy = pedidosHoy.reduce((a, p) => a + Number(p.total || 0), 0);
  const pendientes = pedidosFiltradosSuc.filter(p => p.estado !== 'Completado' && p.estado !== 'Cancelado');
  const historial = pedidosFiltradosSuc.filter(p => p.estado === 'Completado' || p.estado === 'Cancelado');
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
    { id: 'personal', tipo: 'personal', label: 'Personal / Planilla', badge: personalLista.length },
    { id: 'costos', tipo: 'costos', label: 'Costos y Recetas', badge: 0 },
    { id: 'salir', tipo: 'salir', label: 'Cerrar sesión', badge: 0 }
  ];

  return (
            <ScrollView style={{ flex: 1 }} contentContainerStyle={[styles.scroll, { paddingTop: 36, paddingBottom: 110 }]}>
      {imgPreview && (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.92)', zIndex: 99, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
          <Image source={{ uri: imgPreview }} style={{ width: '100%', height: 420, borderRadius: 16, resizeMode: 'contain' }} />
          <TouchableOpacity style={[styles.boton, { marginTop: 16, paddingHorizontal: 28 }]} onPress={() => setImgPreview(null)}>
            <Text style={styles.textoBoton}>CERRAR COMPROBANTE</Text>
          </TouchableOpacity>
        </View>
      )}

      {Boolean(modalConfirm) && (
        <Modal visible={true} transparent animationType="fade" onRequestClose={() => setModalConfirm(null)}>
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.82)', justifyContent: 'center', alignItems: 'center', padding: 20 }}>
            <View style={{ width: '100%', maxWidth: 360, backgroundColor: TARJETA, borderRadius: 20, borderWidth: 2, borderColor: DORADO, padding: 20 }}>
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
        </Modal>
      )}

      {Boolean(modalInfo) && (
        <Modal visible={true} transparent animationType="fade" onRequestClose={() => setModalInfo(null)}>
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.82)', justifyContent: 'center', alignItems: 'center', padding: 20 }}>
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
        </Modal>
      )}

      {Boolean(modalCapturaUrl) && (
        <Modal visible={true} transparent animationType="fade" onRequestClose={() => setModalCapturaUrl(null)}>
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', justifyContent: 'center', alignItems: 'center', padding: 20 }}>
            <View style={{ width: '100%', maxWidth: 420, backgroundColor: TARJETA, borderRadius: 18, borderWidth: 1, borderColor: DORADO, padding: 14 }}>
              <Image source={{ uri: modalCapturaUrl }} style={{ width: '100%', height: 420, borderRadius: 10, resizeMode: 'contain' }} />
              <TouchableOpacity
                style={{ marginTop: 10, backgroundColor: ROJO, borderRadius: 10, paddingVertical: 11, alignItems: 'center' }}
                onPress={() => setModalCapturaUrl(null)}
              >
                <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 12 }}>✕ CERRAR CAPTURA</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
        
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            
      <View style={styles.tarjeta}>
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text style={styles.subtitulo} numberOfLines={2}>
              {sucursalTablet ? `📟 RECEPCIÓN • ${sucursalTablet.nombre.toUpperCase()}` : 'ADMINISTRACIÓN'}
            </Text>
            <Text style={[styles.titulo, { marginBottom: 0 }]}>
              {sucursalTablet ? (sucursalTablet.cajero_nombre || 'Pedidos del Local') : 'Panel Principal'}
            </Text>
            {sucursalTablet && (
              <Text style={{ color: DORADO, fontSize: 12, fontWeight: '800', marginTop: 3 }}>
                🕒 {sucursalTablet.turno_nombre || 'Turno Día'} • {sucursalTablet.turno_horario || '8:00am a 2:00pm'}
              </Text>
            )}
          </View>

            <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', flexShrink: 0 }}>
              <TouchableOpacity
                onPress={() => { const next = !sonidoActivo; setSonidoActivo(next); if (next) reproducirTimbre(); }}
                style={{ backgroundColor: sonidoActivo ? '#14532D' : '#374151', paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: sonidoActivo ? '#22C55E' : '#4B5563' }}
              >
                <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 11 }}>{sonidoActivo ? '🔔' : '🔕'}</Text>
              </TouchableOpacity>
              {sucursalTablet ? (
                <TouchableOpacity
                  style={{ backgroundColor: '#7F1D1D', paddingHorizontal: 11, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: '#EF4444' }}
                  onPress={cerrarSesion}
                >
                  <Text style={{ color: '#FCA5A5', fontWeight: '900', fontSize: 11 }}>🚪 Salir</Text>
                </TouchableOpacity>
              ) : (
                sec !== 'inicio' && (
                  <TouchableOpacity style={[styles.botonSecundario, { paddingHorizontal: 12, paddingVertical: 8 }]} onPress={() => setSec('inicio')}>
                    <Text style={{ color: DORADO, fontWeight: '900', fontSize: 12 }}>← MENÚ</Text>
                  </TouchableOpacity>
                )
              )}
             </View> 
          </View>
        </View>
          {sucursalTablet && (
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 12 }}>
              <TouchableOpacity
                onPress={() => setSec('pedidos')}
                style={{ flex: 1, backgroundColor: sec === 'pedidos' ? DORADO : '#181C24', paddingVertical: 10, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: DORADO }}
              >
                <Text style={{ color: sec === 'pedidos' ? '#000' : '#FFF', fontWeight: '900', fontSize: 11 }}>📋 Pedidos</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setSec('pos')}
                style={{ flex: 1, backgroundColor: sec === 'pos' ? DORADO : '#181C24', paddingVertical: 10, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: DORADO }}
              >
                <Text style={{ color: sec === 'pos' ? '#000' : '#FFF', fontWeight: '900', fontSize: 11 }}>🍽️ Tomar Pedido</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => { setSucursalCierre(String(sucursalTablet.id)); setVistaHistorial('cierre'); setSec('historial'); }}
                style={{ flex: 1, backgroundColor: sec === 'historial' ? DORADO : '#181C24', paddingVertical: 10, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: DORADO }}
              >
                <Text style={{ color: sec === 'historial' ? '#000' : '#FFF', fontWeight: '900', fontSize: 11 }}>💰 Cierre Caja</Text>
              </TouchableOpacity>
            </View>
          )}
      {sec === 'pos' && (() => {
    const listaProdsPos = (Array.isArray(productosPos) ? productosPos : []).filter(pr =>
          pr.disponible !== false &&
          (!posBusq.trim() || String(pr.nombre || '').toLowerCase().includes(posBusq.trim().toLowerCase()))
        );
        const itemsCarritoPos = Object.entries(posCarrito)
          .filter(([, cant]) => Number(cant) > 0)
          .map(([idStr, cant]) => {
        const prod = (Array.isArray(productosPos) ? productosPos : []).find(x => String(x.id) === String(idStr));
            return prod ? { prod, cant: Number(cant), sub: Number(prod.precio || 0) * Number(cant) } : null;
          })
          .filter(Boolean);
        const totalPos = itemsCarritoPos.reduce((acc, it) => acc + it.sub, 0);

        const enviarPedidoPos = async () => {
          if (itemsCarritoPos.length === 0) return mostrarAviso('Carrito vacío', 'Agrega al menos un plato para tomar el pedido.');
          setPosEnviando(true);
          try {
            const codigoGen = `LOC-${Math.floor(100000 + Math.random() * 900000)}`;
            const resumenPlatos = itemsCarritoPos.map(it => `${it.cant}x ${it.prod.nombre}`).join(', ');
            const dirLabel = posModalidad === 'Mesa / Salón'
              ? `🪑 MESA ${posMesa.trim() || 'S/N'} (Consumo en local)`
              : '🛍️ PARA LLEVAR (Mostrador)';

            const rPed = await fetch(`${SUPABASE_URL}/rest/v1/pedidos`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Prefer: 'return=representation',
                apikey: SUPABASE_KEY,
                Authorization: `Bearer ${SUPABASE_KEY}`
              },
                            body: JSON.stringify({
                numero_pedido: codigoGen,
                sucursal_id: Number(sucursalTablet?.id || 1),
                tipo_entrega: 'RECOJO',
                direccion: `${dirLabel}${posCliente.trim() ? ` • Cliente: ${posCliente.trim()}` : ''}`,
                metodo_pago: posMetodoPago,
                subtotal: Number(totalPos.toFixed(2)),
                total: Number(totalPos.toFixed(2)),
                estado: 'En preparación',
                estado_rider: 'Sin asignar',
                recibido_cliente: false
              })
            });

            if (!rPed.ok) { const errTxt = await rPed.text(); throw new Error(errTxt); }
            const creadoArr = await rPed.json();
            const pedId = Array.isArray(creadoArr) && creadoArr[0]?.id ? creadoArr[0].id : null;

            if (pedId) {
              const detallesRows = itemsCarritoPos.map(it => ({
                pedido_id: pedId,
                producto_id: it.prod.id,
                nombre_producto: it.prod.nombre,
                cantidad: it.cant,
                precio_unitario: Number(it.prod.precio || 0),
                subtotal: Number(it.sub.toFixed(2))
              }));
              await fetch(`${SUPABASE_URL}/rest/v1/pedido_detalles`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
                body: JSON.stringify(detallesRows)
              });
            }

            setPosCarrito({});
            setPosMesa('');
            setPosCliente('');
            if (typeof cargarTablas === 'function') await cargarTablas();
            if (typeof recargar === 'function') await recargar();
            setSec('pedidos');
            mostrarAviso('✅ Enviado a Cocina', `Pedido ${codigoGen} (${resumenPlatos}) enviado a cocina por S/ ${totalPos.toFixed(2)}.`);
          } catch (e) {
            mostrarAviso('Error', e.message || 'No se pudo enviar el pedido.');
          }
          setPosEnviando(false);
        };

        return (
          <View>
            <View style={[styles.tarjetaPedido, { borderColor: DORADO }]}>
              <Text style={{ color: DORADO, fontSize: 14, fontWeight: '900', marginBottom: 8 }}>
                🍽️ TOMAR PEDIDO EN LOCAL ({sucursalTablet?.nombre || 'Sucursal'})
              </Text>

              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
                {['Mesa / Salón', 'Para Llevar'].map((mod) => {
                  const sel = posModalidad === mod;
                  return (
                    <TouchableOpacity
                      key={mod}
                      onPress={() => setPosModalidad(mod)}
                      style={{ flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center', backgroundColor: sel ? DORADO : '#181C24', borderWidth: 1, borderColor: sel ? DORADO : '#334155' }}
                    >
                      <Text style={{ color: sel ? '#000' : '#FFF', fontSize: 12, fontWeight: '900' }}>
                        {mod === 'Mesa / Salón' ? '🪑 Mesa / Salón' : '🛍️ Para Llevar'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
                {posModalidad === 'Mesa / Salón' && (
                  <TextInput
                    style={[styles.campo, { flex: 1, marginBottom: 0 }]}
                    placeholder="N° Mesa (ej. 4)"
                    placeholderTextColor="#6B7280"
                    value={posMesa}
                    onChangeText={setPosMesa}
                  />
                )}
                <TextInput
                  style={[styles.campo, { flex: 2, marginBottom: 0 }]}
                  placeholder="Nombre del cliente (opcional)"
                  placeholderTextColor="#6B7280"
                  value={posCliente}
                  onChangeText={setPosCliente}
                />
              </View>

              <View style={{ flexDirection: 'row', gap: 6, marginBottom: 10 }}>
                {['Efectivo', 'Yape / Plin', 'Tarjeta'].map((mp) => {
                  const sel = posMetodoPago === mp;
                  return (
                    <TouchableOpacity
                      key={mp}
                      onPress={() => setPosMetodoPago(mp)}
                      style={{ flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center', backgroundColor: sel ? '#16A34A' : '#181C24', borderWidth: 1, borderColor: sel ? '#4ADE80' : '#334155' }}
                    >
                      <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '900' }}>{mp}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {itemsCarritoPos.length > 0 && (
                <View style={{ backgroundColor: '#12151C', borderWidth: 1, borderColor: '#16A34A', borderRadius: 10, padding: 10, marginBottom: 10 }}>
                  <Text style={{ color: '#4ADE80', fontSize: 11, fontWeight: '900', marginBottom: 4 }}>
                    🛒 RESUMEN DEL PEDIDO ({itemsCarritoPos.reduce((a, b) => a + b.cant, 0)} ítem(s)):
                  </Text>
                  {itemsCarritoPos.map((it) => (
                    <View key={it.prod.id} style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 }}>
                      <Text style={{ color: '#E5E7EB', fontSize: 12 }}>{it.cant}x {it.prod.nombre}</Text>
                      <Text style={{ color: DORADO, fontSize: 12, fontWeight: '800' }}>S/ {it.sub.toFixed(2)}</Text>
                    </View>
                  ))}
                  <TouchableOpacity
                    disabled={posEnviando}
                    onPress={enviarPedidoPos}
                    style={{ backgroundColor: '#16A34A', borderRadius: 10, paddingVertical: 12, alignItems: 'center', marginTop: 8 }}
                  >
                    <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 13 }}>
                      {posEnviando ? 'ENVIANDO A COCINA...' : `✅ COBRAR Y ENVIAR A COCINA • S/ ${totalPos.toFixed(2)}`}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
              <TextInput
                style={[styles.campo, { marginBottom: 8 }]}
                placeholder="🔍 Buscar plato en la carta..."
                placeholderTextColor="#6B7280"
                value={posBusq}
                onChangeText={setPosBusq}
              />

              {listaProdsPos.map((pr) => {
                const cantActual = Number(posCarrito[pr.id] || 0);
                return (
                  <View key={pr.id} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#181C24', borderRadius: 10, padding: 10, marginBottom: 6, borderWidth: 1, borderColor: cantActual > 0 ? DORADO : '#2D3545' }}>
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 13 }}>{pr.nombre}</Text>
                      <Text style={{ color: DORADO, fontWeight: '800', fontSize: 12 }}>S/ {Number(pr.precio || 0).toFixed(2)}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      {cantActual > 0 && (
                        <TouchableOpacity
                          onPress={() => setPosCarrito({ ...posCarrito, [pr.id]: Math.max(0, cantActual - 1) })}
                          style={{ backgroundColor: '#7F1D1D', width: 30, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center' }}
                        >
                          <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 14 }}>-</Text>
                        </TouchableOpacity>
                      )}
                      {cantActual > 0 && (
                        <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 14, minWidth: 18, textAlign: 'center' }}>{cantActual}</Text>
                      )}
                      <TouchableOpacity
                        onPress={() => setPosCarrito({ ...posCarrito, [pr.id]: cantActual + 1 })}
                        style={{ backgroundColor: DORADO, width: 30, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center' }}
                      >
                        <Text style={{ color: '#000', fontWeight: '900', fontSize: 14 }}>+</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        );
      })()}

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
          <View style={[styles.tarjetaPedido, { borderColor: DORADO, marginBottom: 14 }]}>
            <TouchableOpacity
              onPress={() => { setVerHistorialCierres(!verHistorialCierres); cargarCajerosYCierres(); }}
              style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
            >
              <View>
                <Text style={{ color: DORADO, fontSize: 13, fontWeight: '900' }}>🗄️ CIERRES DE CAJA POR SUCURSAL</Text>
                <Text style={{ color: '#9CA3AF', fontSize: 11, marginTop: 2 }}>
                  {cierresHistorial.length} cierre(s) registrado(s) • Toca para {verHistorialCierres ? 'ocultar' : 'desplegar'}
                </Text>
              </View>
              <Text style={{ color: DORADO, fontSize: 16, fontWeight: '900' }}>{verHistorialCierres ? '▲' : '▼'}</Text>
            </TouchableOpacity>

            {verHistorialCierres && (
              <View style={{ marginTop: 12 }}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <TouchableOpacity
                      onPress={() => setSucursalFiltroCierres('todas')}
                      style={{ paddingHorizontal: 11, paddingVertical: 6, borderRadius: 8, backgroundColor: sucursalFiltroCierres === 'todas' ? DORADO : '#181C24' }}
                    >
                      <Text style={{ color: sucursalFiltroCierres === 'todas' ? '#000' : '#FFF', fontSize: 11, fontWeight: '900' }}>Todas</Text>
                    </TouchableOpacity>
                    {(sucursalesAdmin || []).map((s) => (
                      <TouchableOpacity
                        key={s.id}
                        onPress={() => setSucursalFiltroCierres(String(s.id))}
                        style={{ paddingHorizontal: 11, paddingVertical: 6, borderRadius: 8, backgroundColor: String(sucursalFiltroCierres) === String(s.id) ? DORADO : '#181C24' }}
                      >
                        <Text style={{ color: String(sucursalFiltroCierres) === String(s.id) ? '#000' : '#FFF', fontSize: 11, fontWeight: '900' }}>{s.nombre}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>

                {(() => {
                  const diasSem = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
                  const listaC = cierresHistorial.filter(c => sucursalFiltroCierres === 'todas' || String(c.sucursal_id) === String(sucursalFiltroCierres));
                  if (listaC.length === 0) {
                    return <Text style={{ color: '#9CA3AF', fontSize: 12, textAlign: 'center', paddingVertical: 10 }}>Sin cierres de caja registrados.</Text>;
                  }
                  return listaC.map((c, idx) => {
                    const sucObj = (sucursalesAdmin || []).find(s => String(s.id) === String(c.sucursal_id));
                    const fObj = c.cerrado_en ? new Date(c.cerrado_en) : new Date(`${c.fecha}T12:00:00`);
                    const diaNom = diasSem[fObj.getDay()] || '';
                    const fechaStr = fObj.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });
                    const horaStr = c.cerrado_en ? fObj.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', hour12: true }) : '--:--';
                    const abierto = cierreExpandidoId === c.id;
                    const dif = Number(c.diferencia || 0);
                    return (
                      <View key={c.id || idx} style={{ backgroundColor: '#181C24', borderWidth: 1, borderColor: abierto ? DORADO : '#2D3545', borderRadius: 12, padding: 11, marginBottom: 8 }}>
                        <TouchableOpacity
                          onPress={() => setCierreExpandidoId(abierto ? null : c.id)}
                          style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
                        >
                          <View style={{ flex: 1, paddingRight: 8 }}>
                            <Text style={{ color: DORADO, fontSize: 12, fontWeight: '900' }}>
                              🏪 {sucObj?.nombre || `Sede #${c.sucursal_id}`} • Turno #{c.id}
                            </Text>
                            <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '800', marginTop: 2 }}>
                              📅 {diaNom} {fechaStr} • 🕒 {horaStr}
                            </Text>
                            <Text style={{ color: '#9CA3AF', fontSize: 11, marginTop: 2 }}>
                              👤 Cajero(a): <Text style={{ color: '#E5E7EB', fontWeight: '800' }}>{c.cajero_nombre || 'Administrador'}</Text>
                            </Text>
                          </View>
                          <View style={{ alignItems: 'flex-end' }}>
                            <Text style={{ color: '#4ADE80', fontSize: 13, fontWeight: '900' }}>S/ {Number(c.efectivo_real_contado || 0).toFixed(2)}</Text>
                            <Text style={{ color: dif === 0 ? '#4ADE80' : dif > 0 ? '#FDE047' : '#FCA5A5', fontSize: 10, fontWeight: '800' }}>
                              {dif === 0 ? 'Cuadrado' : dif > 0 ? `+S/ ${dif.toFixed(2)}` : `-S/ ${Math.abs(dif).toFixed(2)}`} {abierto ? '▲' : '▼'}
                            </Text>
                          </View>
                        </TouchableOpacity>

                        {abierto && (
                          <View style={{ marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#2D3545', gap: 4 }}>
                            <Text style={{ color: '#D1D5DB', fontSize: 11 }}>• Monto inicial: S/ {Number(c.monto_inicial || 0).toFixed(2)}</Text>
                            <Text style={{ color: '#D1D5DB', fontSize: 11 }}>• Ventas efectivo: S/ {Number(c.ventas_efectivo || 0).toFixed(2)}</Text>
                            <Text style={{ color: '#D1D5DB', fontSize: 11 }}>• Ventas Yape / Plin: S/ {Number(c.ventas_yape_plin || 0).toFixed(2)}</Text>
                            <Text style={{ color: '#D1D5DB', fontSize: 11 }}>• Ventas Tarjeta: S/ {Number(c.ventas_tarjeta || 0).toFixed(2)}</Text>
                            <Text style={{ color: '#FCA5A5', fontSize: 11 }}>• Adelantos personal: -S/ {Number(c.adelantos_efectivo || 0).toFixed(2)}</Text>
                            <Text style={{ color: DORADO, fontSize: 12, fontWeight: '900', marginTop: 2 }}>
                              • Esperado: S/ {Number(c.efectivo_esperado || 0).toFixed(2)} | Contado: S/ {Number(c.efectivo_real_contado || 0).toFixed(2)}
                            </Text>
                            {c.observaciones ? (
                              <Text style={{ color: '#9CA3AF', fontSize: 11, fontStyle: 'italic', marginTop: 2 }}>📝 Obs: {c.observaciones}</Text>
                            ) : null}
                          </View>
                        )}
                      </View>
                    );
                  });
                })()}
              </View>
            )}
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
      {sec === 'costos' && (
    <ScrollView ref={scrollCostosRef} style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 140 }}>
          <View style={{ flexDirection: 'row', gap: 6, marginBottom: 12 }}>
            {[
              { id: 'recetas', label: '1. RECETAS' },
              { id: 'insumos', label: '2. INSUMOS' },
              { id: 'config', label: '3. GASTOS' }
            ].map((t) => (
              <TouchableOpacity
                key={t.id}
                onPress={() => setTabCostos(t.id)}
                style={{ flex: 1, paddingVertical: 10, borderRadius: 10, backgroundColor: tabCostos === t.id ? ROJO : TARJETA, borderWidth: 1, borderColor: tabCostos === t.id ? DORADO : BORDE, alignItems: 'center' }}
              >
                <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 10 }}>{t.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

                    {tabCostos === 'insumos' && (
            <View>
              {/* Formulario normal para registrar insumo nuevo */}
              {!insEditandoId && (
                <View style={[styles.tarjetaPedido, { borderColor: DORADO }]}>
                  <Text style={{ color: DORADO, fontWeight: '900', fontSize: 14, marginBottom: 8 }}>REGISTRAR COMPRA / INSUMO</Text>
                  <TextInput style={styles.campo} placeholder="Nombre (ej. Pollo, Arroz, Envase)" placeholderTextColor="#6B7280" value={insNombre} onChangeText={setInsNombre} />
                  <View style={{ flexDirection: 'row', gap: 6, marginBottom: 8 }}>
                    {['kg', 'lt', 'unidad'].map((u) => (
                      <TouchableOpacity key={u} onPress={() => setInsUnidad(u)} style={{ flex: 1, paddingVertical: 8, borderRadius: 8, backgroundColor: insUnidad === u ? ROJO : '#1F2937', alignItems: 'center' }}>
                        <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 11 }}>{u.toUpperCase()}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <TextInput style={styles.campo} keyboardType="numeric" placeholder={`Cantidad comprada (${insUnidad})`} placeholderTextColor="#6B7280" value={insCantidad} onChangeText={setInsCantidad} />
                  <TextInput style={styles.campo} keyboardType="numeric" placeholder="Precio pagado S/" placeholderTextColor="#6B7280" value={insPrecio} onChangeText={setInsPrecio} />
                  <TextInput style={styles.campo} keyboardType="numeric" placeholder="% Merma / desperdicio (opcional)" placeholderTextColor="#6B7280" value={insMerma} onChangeText={setInsMerma} />
                  <TouchableOpacity
                    style={styles.boton}
                    onPress={async () => {
                      if (!insNombre || !insCantidad || !insPrecio) return mostrarAviso('Aviso', 'Completa nombre, cantidad y precio.');
                      await fetch(`${SUPABASE_URL}/rest/v1/insumos`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
                        body: JSON.stringify({ nombre: insNombre.trim(), unidad_compra: insUnidad, cantidad_compra: Number(insCantidad), precio_compra: Number(insPrecio), porcentaje_merma: Number(insMerma || 0) })
                      });
                      setInsNombre(''); setInsUnidad('kg'); setInsCantidad(''); setInsPrecio(''); setInsMerma('0');
                      cargarDatosCostos();
                      mostrarAviso('Guardado', 'Insumo registrado.');
                    }}
                  >
                    <Text style={styles.textoBoton}>GUARDAR INSUMO</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Lista de insumos */}
              {listaInsumos.map((ins) => {
                const cBase = costoUnitarioBase(ins);
                const suf = ins.unidad_compra === 'kg' ? 'g' : ins.unidad_compra === 'lt' ? 'ml' : 'unid';
                return (
                  <View key={ins.id} style={[styles.tarjetaPedido, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}>
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 13 }}>{ins.nombre}</Text>
                      <Text style={{ color: '#9CA3AF', fontSize: 11 }}>{ins.cantidad_compra} {ins.unidad_compra} a S/ {Number(ins.precio_compra).toFixed(2)} (Merma {ins.porcentaje_merma || 0}%)</Text>
                      <Text style={{ color: DORADO, fontSize: 11, fontWeight: '800' }}>Real: S/ {cBase.toFixed(4)} / 1 {suf}</Text>
                    </View>

                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      <TouchableOpacity
                        onPress={() => {
                          setInsEditandoId(ins.id);
                          setInsNombre(ins.nombre);
                          setInsUnidad(ins.unidad_compra);
                          setInsCantidad(String(ins.cantidad_compra));
                          setInsPrecio(String(ins.precio_compra));
                          setInsMerma(String(ins.porcentaje_merma || 0));
                        }}
                        style={{ backgroundColor: '#1D4ED8', paddingVertical: 8, paddingHorizontal: 10, borderRadius: 8 }}
                      >
                        <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 11 }}>✏️</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={async () => {
                          await fetch(`${SUPABASE_URL}/rest/v1/insumos?id=eq.${ins.id}`, {
                            method: 'DELETE',
                            headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
                          });
                          cargarDatosCostos();
                        }}
                        style={{ backgroundColor: '#7F1D1D', paddingVertical: 8, paddingHorizontal: 10, borderRadius: 8 }}
                      >
                        <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 11 }}>X</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}

              {/* VENTANA FLOTANTE (MODAL) EN EL CENTRO PARA EDITAR */}
              <Modal visible={Boolean(insEditandoId)} transparent animationType="fade">
                <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.82)', justifyContent: 'center', padding: 16 }}>
                  <View style={[styles.tarjetaPedido, { borderColor: '#3B82F6', borderWidth: 2, backgroundColor: '#111827' }]}>
                    <Text style={{ color: '#60A5FA', fontWeight: '900', fontSize: 15, marginBottom: 10, textAlign: 'center' }}>
                      ✏️ EDITAR INSUMO
                    </Text>

                    <TextInput style={styles.campo} placeholder="Nombre" placeholderTextColor="#6B7280" value={insNombre} onChangeText={setInsNombre} />

                    <View style={{ flexDirection: 'row', gap: 6, marginBottom: 8 }}>
                      {['kg', 'lt', 'unidad'].map((u) => (
                        <TouchableOpacity key={u} onPress={() => setInsUnidad(u)} style={{ flex: 1, paddingVertical: 8, borderRadius: 8, backgroundColor: insUnidad === u ? ROJO : '#1F2937', alignItems: 'center' }}>
                          <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 11 }}>{u.toUpperCase()}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>

                    <Text style={{ color: '#9CA3AF', fontSize: 10, marginBottom: 2 }}>CANTIDAD COMPRADA ({insUnidad.toUpperCase()})</Text>
                    <TextInput style={styles.campo} keyboardType="numeric" value={insCantidad} onChangeText={setInsCantidad} />

                    <Text style={{ color: '#9CA3AF', fontSize: 10, marginBottom: 2 }}>PRECIO TOTAL PAGADO (S/)</Text>
                    <TextInput style={styles.campo} keyboardType="numeric" value={insPrecio} onChangeText={setInsPrecio} />

                    <Text style={{ color: '#9CA3AF', fontSize: 10, marginBottom: 2 }}>% MERMA / DESPERDICIO</Text>
                    <TextInput style={styles.campo} keyboardType="numeric" value={insMerma} onChangeText={setInsMerma} />

                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                      <TouchableOpacity
                        style={[styles.boton, { flex: 1, backgroundColor: '#374151' }]}
                        onPress={() => {
                          setInsEditandoId(null);
                          setInsNombre(''); setInsUnidad('kg'); setInsCantidad(''); setInsPrecio(''); setInsMerma('0');
                        }}
                      >
                        <Text style={styles.textoBoton}>CANCELAR</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.boton, { flex: 1.5, backgroundColor: '#2563EB' }]}
                        onPress={async () => {
                          if (!insNombre || !insCantidad || !insPrecio) return mostrarAviso('Aviso', 'Completa los datos.');
                          await fetch(`${SUPABASE_URL}/rest/v1/insumos?id=eq.${insEditandoId}`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
                            body: JSON.stringify({
                              nombre: insNombre.trim(),
                              unidad_compra: insUnidad,
                              cantidad_compra: Number(insCantidad),
                              precio_compra: Number(insPrecio),
                              porcentaje_merma: Number(insMerma || 0)
                            })
                          });
                          setInsEditandoId(null);
                          setInsNombre(''); setInsUnidad('kg'); setInsCantidad(''); setInsPrecio(''); setInsMerma('0');
                          cargarDatosCostos();
                          mostrarAviso('Actualizado', 'Insumo modificado.');
                        }}
                      >
                        <Text style={styles.textoBoton}>GUARDAR CAMBIOS</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              </Modal>
            </View>
          )}
                      
                  {tabCostos === 'recetas' && (() => {
            const listaProductos = Array.isArray(catalogo) ? catalogo : [];
            const prodActual = listaProductos.find((p) => String(p.id) === String(prodSeleccionadoCostos));

            let cSalon = 0, cDelivery = 0;
            listaInsumos.forEach((ins) => {
              const cant = Number(cantidadesExcel[String(ins.id)] || 0);
              if (cant > 0) {
                const sub = costoUnitarioBase(ins) * cant;
                if (deliveryExcel[String(ins.id)]) cDelivery += sub;
                else cSalon += sub;
              }
            });

            const pctG = Number(configCostos.porcentaje_gastos_fijos || 0) / 100;
            const pctM = Number(configCostos.porcentaje_ganancia_deseada || 0) / 100;
            const costoTotal = (cSalon + cDelivery) * (1 + pctG);
            const precioRec = pctM < 0.9 ? costoTotal / (1 - pctM) : costoTotal * 1.5;
            const precioAct = Number(prodActual?.precio || 0);
            const ganancia = precioAct - costoTotal;
            const margen = precioAct > 0 ? (ganancia / precioAct) * 100 : 0;

            const insumosFiltrados = listaInsumos.filter((i) =>
              i.nombre.toLowerCase().includes(busquedaInsumoRec.toLowerCase().trim())
            );

            const platosConReceta = listaProductos.filter(
              (p) => String(p.id) !== String(prodSeleccionadoCostos) && listaRecetas.some((r) => String(r.producto_id) === String(p.id))
            );

            const clonarRecetaDe = (otroProdId) => {
              const cants = {};
              const delivs = {};
              listaRecetas
                .filter((r) => String(r.producto_id) === String(otroProdId))
                .forEach((r) => {
                  cants[String(r.insumo_id)] = String(r.cantidad_usada);
                  delivs[String(r.insumo_id)] = Boolean(r.solo_delivery);
                });
              setCantidadesExcel(cants);
              setDeliveryExcel(delivs);
              mostrarAviso('Clonado', 'Cantidades copiadas. Ajusta y guarda.');
            };

            const guardarTablaExcel = async () => {
              if (!prodActual) return;
              setGuardandoRecetaExcel(true);
              try {
                await fetch(`${SUPABASE_URL}/rest/v1/producto_recetas?producto_id=eq.${prodActual.id}`, {
                  method: 'DELETE',
                  headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
                });
                const filasNuevas = listaInsumos
                  .filter((ins) => Number(cantidadesExcel[String(ins.id)] || 0) > 0)
                  .map((ins) => ({
                    producto_id: prodActual.id,
                    insumo_id: ins.id,
                    cantidad_usada: Number(cantidadesExcel[String(ins.id)]),
                    solo_delivery: Boolean(deliveryExcel[String(ins.id)])
                  }));
                if (filasNuevas.length > 0) {
                  await fetch(`${SUPABASE_URL}/rest/v1/producto_recetas`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
                    body: JSON.stringify(filasNuevas)
                  });
                }
                await cargarDatosCostos();
                mostrarAviso('Guardado', `Receta guardada (${filasNuevas.length} insumos).`);
              } catch (e) {
                mostrarAviso('Error', e.message);
              }
              setGuardandoRecetaExcel(false);
            };
            return (
              <View>
                <View style={[styles.tarjetaPedido, { borderColor: DORADO }]}>
                  <Text style={{ color: DORADO, fontWeight: '900', fontSize: 13, marginBottom: 8 }}>1. ELIGE UN PLATO DE TU MENÚ</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      {listaProductos.map((prod) => (
                        <TouchableOpacity
                          key={prod.id}
                          onPress={() => setProdSeleccionadoCostos(String(prod.id))}
                          style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: String(prodSeleccionadoCostos) === String(prod.id) ? ROJO : '#1F2937', borderWidth: 1, borderColor: String(prodSeleccionadoCostos) === String(prod.id) ? DORADO : BORDE }}
                        >
                          <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 11 }}>{prod.nombre}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </ScrollView>
                </View>

                {prodActual && (
                  <>
                    {platosConReceta.length > 0 && (
                      <View style={{ marginBottom: 10 }}>
                        <Text style={{ color: '#9CA3AF', fontSize: 11, marginBottom: 4 }}>📋 COPIAR RECETA DESDE:</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                          <View style={{ flexDirection: 'row', gap: 6 }}>
                            {platosConReceta.map((otro) => (
                              <TouchableOpacity key={otro.id} onPress={() => clonarRecetaDe(otro.id)} style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: '#1E3A8A', borderWidth: 1, borderColor: '#3B82F6' }}>
                                <Text style={{ color: '#DBEAFE', fontSize: 10, fontWeight: '800' }}>Copiar {otro.nombre}</Text>
                              </TouchableOpacity>
                            ))}
                          </View>
                        </ScrollView>
                      </View>
                    )}

                    <View style={[styles.tarjetaPedido, { padding: 10 }]}>
                      <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 13, marginBottom: 8 }}>2. HOJA DE COSTOS: {prodActual.nombre.toUpperCase()}</Text>
                      <TextInput style={[styles.campo, { marginBottom: 8 }]} placeholder="🔍 Buscar insumo..." placeholderTextColor="#6B7280" value={busquedaInsumoRec} onChangeText={setBusquedaInsumoRec} />

                      <View style={{ flexDirection: 'row', backgroundColor: '#111827', paddingVertical: 8, paddingHorizontal: 6, borderTopLeftRadius: 8, borderTopRightRadius: 8, borderBottomWidth: 1, borderColor: DORADO }}>
                        <Text style={{ flex: 2.2, color: DORADO, fontWeight: '900', fontSize: 10 }}>INSUMO</Text>
                        <Text style={{ flex: 1.3, color: DORADO, fontWeight: '900', fontSize: 10, textAlign: 'center' }}>CANTIDAD</Text>
                        <Text style={{ flex: 0.8, color: DORADO, fontWeight: '900', fontSize: 10, textAlign: 'center' }}>DELIV</Text>
                        <Text style={{ flex: 1.1, color: DORADO, fontWeight: '900', fontSize: 10, textAlign: 'right' }}>COSTO</Text>
                      </View>

                      {insumosFiltrados.map((ins, idx) => {
                        const idStr = String(ins.id);
                        const valCant = cantidadesExcel[idStr] ?? '';
                        const cantNum = Number(valCant || 0);
                        const esDeliv = Boolean(deliveryExcel[idStr]);
                        const costoFila = costoUnitarioBase(ins) * cantNum;
                        const suf = ins.unidad_compra === 'kg' ? 'g' : ins.unidad_compra === 'lt' ? 'ml' : 'unid';
                        const activa = cantNum > 0;

                        return (
                          <View key={ins.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 7, paddingHorizontal: 6, backgroundColor: activa ? 'rgba(22, 163, 74, 0.14)' : idx % 2 === 0 ? '#18181B' : '#1F1F23', borderBottomWidth: 1, borderColor: '#27272A' }}>
                            <View style={{ flex: 2.2, paddingRight: 4 }}>
                              <Text style={{ color: activa ? '#4ADE80' : '#E5E7EB', fontWeight: activa ? '900' : '600', fontSize: 11 }}>{ins.nombre}</Text>
                              <Text style={{ color: '#9CA3AF', fontSize: 9 }}>en {suf}</Text>
                            </View>
                            <View style={{ flex: 1.3, alignItems: 'center' }}>
                              <TextInput
                                keyboardType="numeric"
                                placeholder="0"
                                placeholderTextColor="#52525B"
                                value={valCant}
                                onChangeText={(txt) => setCantidadesExcel({ ...cantidadesExcel, [idStr]: txt })}
                                style={{ width: '90%', backgroundColor: '#09090B', color: '#FFF', borderWidth: 1, borderColor: activa ? '#16A34A' : '#3F3F46', borderRadius: 6, paddingVertical: 4, paddingHorizontal: 6, textAlign: 'center', fontWeight: '900', fontSize: 12 }}
                              />
                            </View>
                            <View style={{ flex: 0.8, alignItems: 'center' }}>
                              <TouchableOpacity onPress={() => setDeliveryExcel({ ...deliveryExcel, [idStr]: !esDeliv })} style={{ width: 22, height: 22, borderRadius: 5, backgroundColor: esDeliv ? DORADO : '#27272A', borderWidth: 1, borderColor: esDeliv ? '#FFF' : '#52525B', alignItems: 'center', justifyContent: 'center' }}>
                                {esDeliv && <Text style={{ color: '#000', fontWeight: '900', fontSize: 11 }}>✓</Text>}
                              </TouchableOpacity>
                            </View>
                            <View style={{ flex: 1.1, alignItems: 'flex-end' }}>
                              <Text style={{ color: activa ? DORADO : '#71717A', fontWeight: '900', fontSize: 11 }}>S/ {costoFila.toFixed(2)}</Text>
                            </View>
                          </View>
                        );
                      })}

                      <TouchableOpacity style={[styles.boton, { marginTop: 12 }]} disabled={guardandoRecetaExcel} onPress={guardarTablaExcel}>
                        <Text style={styles.textoBoton}>{guardandoRecetaExcel ? 'GUARDANDO TABLA...' : '💾 GUARDAR TODA LA RECETA'}</Text>
                      </TouchableOpacity>
                    </View>

                    <View style={[styles.tarjetaPedido, { borderColor: ganancia > 0 ? '#16A34A' : ROJO, backgroundColor: '#111827' }]}>
                      <Text style={{ color: DORADO, fontWeight: '900', fontSize: 14, marginBottom: 6 }}>📊 RESULTADO EN VIVO</Text>
                      <Text style={{ color: '#D1D5DB', fontSize: 12 }}>Comida: S/ {cSalon.toFixed(2)} | Empaque: S/ {cDelivery.toFixed(2)} | Gastos ({configCostos.porcentaje_gastos_fijos}%): S/ {((cSalon + cDelivery) * pctG).toFixed(2)}</Text>
                      <Text style={{ color: '#FFF', fontSize: 14, fontWeight: '900', marginTop: 4 }}>COSTO TOTAL REAL: S/ {costoTotal.toFixed(2)}</Text>
                      <Text style={{ color: DORADO, fontSize: 14, fontWeight: '900' }}>PRECIO SUGERIDO ({configCostos.porcentaje_ganancia_deseada}%): S/ {precioRec.toFixed(2)}</Text>
                      <Text style={{ color: ganancia > 0 ? '#4ADE80' : '#FCA5A5', fontWeight: '900', fontSize: 13, marginTop: 6 }}>
                        Carta: S/ {precioAct.toFixed(2)} → {ganancia > 0 ? `✅ GANAS S/ ${ganancia.toFixed(2)} (${margen.toFixed(0)}%)` : `🚨 PIERDES S/ ${Math.abs(ganancia).toFixed(2)}`}
                      </Text>
                    </View>
                  </>
                )}
              </View>
            );
          })()}


          {tabCostos === 'config' && (
            <View style={[styles.tarjetaPedido, { borderColor: DORADO }]}>
              <Text style={{ color: DORADO, fontWeight: '900', fontSize: 14, marginBottom: 8 }}>GASTOS FIJOS Y MARGEN</Text>
              <Text style={{ color: '#9CA3AF', fontSize: 11 }}>% GASTOS FIJOS (Luz, gas, alquiler, sueldos)</Text>
              <TextInput style={styles.campo} keyboardType="numeric" value={String(configCostos.porcentaje_gastos_fijos)} onChangeText={(v) => setConfigCostos({ ...configCostos, porcentaje_gastos_fijos: v })} />
              <Text style={{ color: '#9CA3AF', fontSize: 11 }}>% GANANCIA LIMPIA DESEADA</Text>
              <TextInput style={styles.campo} keyboardType="numeric" value={String(configCostos.porcentaje_ganancia_deseada)} onChangeText={(v) => setConfigCostos({ ...configCostos, porcentaje_ganancia_deseada: v })} />
              <TouchableOpacity
                style={styles.boton}
                onPress={async () => {
                  await fetch(`${SUPABASE_URL}/rest/v1/config_costos?id=eq.1`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
                    body: JSON.stringify({ porcentaje_gastos_fijos: Number(configCostos.porcentaje_gastos_fijos || 0), porcentaje_ganancia_deseada: Number(configCostos.porcentaje_ganancia_deseada || 0) })
                  });
                  mostrarAviso('Guardado', 'Porcentajes actualizados.');
                }}
              >
                <Text style={styles.textoBoton}>GUARDAR CONFIGURACIÓN</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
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

                const esConRider = (p) => {
          const st = String(p.estado || '').toLowerCase();
          return st === 'en camino' || st === 'entregado' || Boolean(p.rider_id || p.rider_nombre);
        };
        const pActivos = ordenarCola(pedidosFiltradosSuc.filter(p => p.estado !== 'Completado' && p.estado !== 'Cancelado' && !esConRider(p)));
        const pConRider = ordenarCola(pedidosFiltradosSuc.filter(p => p.estado !== 'Completado' && p.estado !== 'Cancelado' && esConRider(p)));
                const ultimoCierreSuc = cierresHistorial.find(c =>
          sucursalFiltroPed === 'todas' || String(c.sucursal_id ) === String(sucursalFiltroPed)
        );
        const inicioTurnoTs = ultimoCierreSuc?.cerrado_en
          ? new Date(ultimoCierreSuc.cerrado_en).getTime()
          : inicioHoyUtc;
        const pHoy = ordenarCola(pedidosFiltradosSuc.filter(p => tsP(p) >= inicioTurnoTs));
        const pAyer = ordenarCola(pedidosFiltradosSuc.filter(p => tsP(p) >= inicioAyerUtc && tsP(p) < inicioHoyUtc));
        const pEstaSem = ordenarCola(pedidosFiltradosSuc.filter(p => tsP(p) >= inicioSemanaUtc));
        const pSemPas = ordenarCola(pedidosFiltradosSuc.filter(p => tsP(p) >= inicioSemanaPasadaUtc && tsP(p) < inicioSemanaUtc));
        const pEsteMes = ordenarCola(pedidosFiltradosSuc.filter(p => tsP(p) >= inicioMesUtc));
        const pMesPas = ordenarCola(pedidosFiltradosSuc.filter(p => tsP(p) >= inicioMesPasadoUtc && tsP(p) < inicioMesUtc));
        const pCancelados = pedidosFiltradosSuc.filter(p => p.estado === 'Cancelado').sort((a, b) => tsP(b) - tsP(a));

        const mapaP = {
          activos: { titulo: 'En cocina (entrantes)', lista: pActivos },
          con_rider: { titulo: 'Con Rider (en ruta / por liquidar)', lista: pConRider },
         hoy: { titulo: 'Turno actual (desde último cierre)', lista: pHoy },
          ayer: { titulo: 'Ayer', lista: pAyer },
          esta_semana: { titulo: 'Esta semana', lista: pEstaSem },
          semana_pasada: { titulo: 'Semana pasada', lista: pSemPas },
          este_mes: { titulo: 'Este mes', lista: pEsteMes },
          mes_pasado: { titulo: 'Mes pasado', lista: pMesPas },
          cancelados: { titulo: 'Cancelados', lista: pCancelados }
        };
        const infoP = mapaP[periodoPedido] || mapaP.activos;

        const siguientePaso = (st) => {
          if (st === 'Pendiente') return { next: 'Aceptado', texto: '✅ ACEPTAR PEDIDO', color: '#16A34A' };
          if (st === 'Aceptado') return { next: 'En preparación', texto: '👨‍🍳 MARCAR EN PREPARACIÓN', color: '#D97706' };
          if (st === 'En preparación' || st === 'En preparacion') return { next: 'Listo', texto: '📦 MARCAR LISTO PARA ENTREGA', color: '#2563EB' };
          if (st === 'Listo' || st === 'En camino' || st === 'Entregado') return { next: 'Completado', texto: '🏁 COMPLETAR / LIQUIDAR PEDIDO', color: '#16A34A' };
          return null;
        };

                            return (
          <View>
                      {!sucursalTablet && sucursalesAdmin.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }} contentContainerStyle={{ gap: 8 }}>
                <TouchableOpacity
                  onPress={() => cambiarSucursalFiltroPed('todas')}
                  style={{
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderRadius: 10,
                    backgroundColor: sucursalFiltroPed === 'todas' ? ROJO : TARJETA,
                    borderWidth: 1,
                    borderColor: sucursalFiltroPed === 'todas' ? DORADO : BORDE,
                  }}
                >
                  <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 12 }}>Todas las sedes</Text>
                </TouchableOpacity>
                {sucursalesAdmin.map((suc) => {
                  const activo = String(sucursalFiltroPed) === String(suc.id);
                  return (
                    <TouchableOpacity
                      key={suc.id}
                      onPress={() => cambiarSucursalFiltroPed(String(suc.id))}
                      style={{
                        paddingHorizontal: 14,
                        paddingVertical: 8,
                        borderRadius: 10,
                        backgroundColor: activo ? ROJO : TARJETA,
                        borderWidth: 1,
                        borderColor: activo ? DORADO : BORDE,
                      }}
                    >
                      <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 12 }}>
                        {suc.nombre} {activo ? '🔔' : ''}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}
              
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                       {[
              { id: 'activos', titulo: '🔥 En cocina (nuevos)', cant: pActivos.length },
              { id: 'con_rider', titulo: '🛵 Con Rider (ruta)', cant: pConRider.length },
              { id: 'hoy', titulo: 'Turno actual (cierre caja)', cant: pHoy.length },
              { id: 'ayer', titulo: 'Ayer', cant: pAyer.length },
              { id: 'esta_semana', titulo: 'Esta semana', cant: pEstaSem.length },
              { id: 'semana_pasada', titulo: 'Semana pasada', cant: pSemPas.length },
              { id: 'este_mes', titulo: 'Este mes', cant: pEsteMes.length },
              { id: 'mes_pasado', titulo: 'Mes pasado', cant: pMesPas.length },
              { id: 'cancelados', titulo: 'Cancelados / Devueltos', cant: pCancelados.length }
            ].map((item) => (

                <TouchableOpacity key={item.id} onPress={() => setPeriodoPedido(item.id)} style={{ width: '48%', backgroundColor: periodoPedido === item.id ? '#1E1A10' : TARJETA, borderWidth: 1.5, borderColor: periodoPedido === item.id ? (item.id === 'cancelados' ? ROJO : DORADO) : BORDE, borderRadius: 12, padding: 10 }}>
                  <Text style={{ color: '#9CA3AF', fontSize: 11, fontWeight: '800' }}>{item.titulo}</Text>
                  <Text style={{ color: item.id === 'cancelados' ? '#FCA5A5' : DORADO, fontSize: 18, fontWeight: '900', marginTop: 2 }}>{item.cant} pedidos</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.titulo}>PEDIDOS: {infoP.titulo.toUpperCase()} ({infoP.lista.length})</Text>
            {infoP.lista.length === 0 ? (
              <View style={styles.tarjetaVacia}><Text style={styles.textoVacio}>Sin pedidos en este periodo.</Text></View>
            ) : (
              infoP.lista.map(p => {
                const paso = siguientePaso(p.estado);
                const telCli = String(p.perfiles?.telefono || '').replace(/\D/g, '');
                return (
                  <View key={p.id} style={[styles.tarjetaPedido, { borderColor: p.estado === 'Pendiente' ? ROJO : p.estado === 'Cancelado' ? '#7F1D1D' : BORDE, borderWidth: 1.5 }]}>
                    <View style={styles.filaEntre}>
                      <Text style={[styles.numeroPedido, { color: DORADO, fontWeight: '900', fontSize: 16 }]}>{p.numero_pedido} • {p.perfiles?.nombre_completo || 'Cliente'}</Text>
                      <View style={{ backgroundColor: p.estado === 'Pendiente' ? ROJO : p.estado === 'Completado' ? '#16A34A' : p.estado === 'Cancelado' ? '#991B1B' : '#1E293B', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 }}>
                        <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 11 }}>{p.estado}</Text>
                      </View>
                    </View>
                    <Text style={styles.descripcionPedido}>Tel: {p.perfiles?.telefono || ''} • {p.tipo_entrega} • Pago: {p.metodo_pago}</Text>
                    {!!p.direccion && <Text style={styles.descripcionPedido}>Dir: {String(p.direccion).split('|').at(0)}</Text>}
                    {!!p.estado_rider && <Text style={[styles.descripcionPedido, { color: DORADO, fontWeight: '800' }]}>Motorizado: {p.estado_rider}</Text>}
                    {Array.isArray(p.pedido_detalles) && p.pedido_detalles.length > 0 && (
                      <View style={{ backgroundColor: '#0B0C10', borderRadius: 10, padding: 8, marginTop: 6 }}>
                        {p.pedido_detalles.map((d, idx) => (
                          <Text key={idx} style={{ color: '#E5E7EB', fontSize: 12 }}>• {d.cantidad}x {d.nombre_item || d.productos?.nombre || d.nombre || d.titulo || 'Producto'} (S/ {Number(d.subtotal || 0).toFixed(2)})</Text>
                        ))}
                      </View>
                    )}
                    <Text style={{ color: DORADO, fontSize: 16, fontWeight: '900', marginTop: 8 }}>Total: S/ {Number(p.total).toFixed(2)}</Text>
                      {(p.estado === 'Entregado' || p.estado === 'Completado') && Boolean(p.rider_id || p.rider_nombre) && (
                        <View style={{ backgroundColor: p.efectivo_rendido ? '#052E16' : '#1E293B', borderWidth: 1, borderColor: p.efectivo_rendido ? '#16A34A' : DORADO, borderRadius: 8, padding: 8, marginTop: 6, marginBottom: 4 }}>
                          <Text style={{ color: '#4ADE80', fontSize: 11, fontWeight: '900' }}>
                            📦 EL CLIENTE YA RECIBIÓ EL PEDIDO
                          </Text>
                          {String(p.metodo_pago || '').toLowerCase().includes('efectivo') && (
                            <Text style={{ color: p.efectivo_rendido ? '#86EFAC' : '#FDE047', fontSize: 11, fontWeight: '800', marginTop: 2 }}>
                              {p.efectivo_rendido
                                ? `✅ Efectivo entregado en caja (${p.rider_nombre || 'Rider'})`
                                : `💵 EFECTIVO POR ENTREGAR EN CAJA: S/ ${Number(p.total || 0).toFixed(2)} (${p.rider_nombre || 'Rider asignado'})`}
                            </Text>
                          )}
                        </View>
                      )}
                                                      {(() => {
                    const notasTxt = String(p.notas || '');
                    const matchProp = notasTxt.match(/COMPROBANTE_PROPINA:\s*(data:image\/[^|\s]+|https?:\/\/[^|\s]+)/i);
                    const sinPropTxt = notasTxt.replace(/COMPROBANTE_PROPINA:\s*(data:image\/[^|\s]+|https?:\/\/[^|\s]+)/i, '');
                    const matchMain = sinPropTxt.match(/COMPROBANTE:\s*(data:image\/[^|\s]+|https?:\/\/[^|\s]+)/i);
                    const urlPago = p.comprobante_url || p.captura_url || p.voucher_url || p.imagen_pago || (matchMain ? matchMain[1] : null);
                    const urlPropina = matchProp ? matchProp[1] : null;
                    const propNum = Number(p.propina || 0);
                    const alertaMonto = notasTxt.includes('⚠️');

                    if (!urlPago && !urlPropina && propNum <= 0) return null;
                    return (
                      <View style={{ marginTop: 8, marginBottom: 4, backgroundColor: '#0B1220', borderWidth: 1, borderColor: alertaMonto ? '#EF4444' : '#3B82F6', borderRadius: 12, padding: 10 }}>
                        {propNum > 0 && (
                          <View style={{ backgroundColor: '#422006', borderWidth: 1, borderColor: DORADO, borderRadius: 8, padding: 8, marginBottom: 8 }}>
                            <Text style={{ color: '#FDE047', fontSize: 11, fontWeight: '900' }}>
                              🎁 PROPINA DECLARADA: S/ {propNum.toFixed(2)} (Total esperado: S/ {Number(p.total || 0).toFixed(2)})
                            </Text>
                            {alertaMonto && (
                              <Text style={{ color: '#FCA5A5', fontSize: 10, fontWeight: '800', marginTop: 2 }}>
                                ⚠️ El lector automático sugiere verificar el monto en la captura.
                              </Text>
                            )}
                            <TouchableOpacity
                              style={{ marginTop: 6, backgroundColor: '#7F1D1D', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 7, alignSelf: 'flex-start' }}
                              onPress={() => {
                                setModalConfirm({
                                  titulo: 'Quitar propina no pagada',
                                  mensaje: `¿Confirmas quitar la propina de S/ ${propNum.toFixed(2)} del pedido ${p.numero_pedido}? Se restará del total y de la boleta del repartidor.`,
                                  onConfirm: async () => {
                                    const nuevoTotal = Math.max(0, Number(p.total || 0) - propNum);
                                    await fetch(`${SUPABASE_URL}/rest/v1/pedidos?id=eq.${p.id}`, {
                                      method: 'PATCH',
                                      headers: hdrs,
                                      body: JSON.stringify({ propina: 0, total: nuevoTotal })
                                    });
                                    await recargar();
                                    mostrarAviso('Propina retirada', `Se descontó S/ ${propNum.toFixed(2)} y el total quedó en S/ ${nuevoTotal.toFixed(2)}.`);
                                  }
                                });
                              }}
                            >
                              <Text style={{ color: '#FFF', fontSize: 10, fontWeight: '900' }}>✕ QUITAR PROPINA SI NO FUE PAGADA</Text>
                            </TouchableOpacity>
                          </View>
                        )}

                        {urlPago && (
                          <View style={{ marginBottom: urlPropina ? 8 : 0 }}>
                            <Text style={{ color: '#93C5FD', fontWeight: '900', fontSize: 11, marginBottom: 6 }}>COMPROBANTE DE PAGO PRINCIPAL:</Text>
                            <TouchableOpacity onPress={() => setModalCapturaUrl(urlPago)}>
                              <Image source={{ uri: urlPago }} style={{ width: '100%', height: 180, borderRadius: 8, backgroundColor: '#000' }} resizeMode="contain" />
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={{ marginTop: 6, backgroundColor: '#1D4ED8', borderRadius: 8, paddingVertical: 7, alignItems: 'center' }}
                              onPress={() => setModalCapturaUrl(urlPago)}
                            >
                              <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 11 }}>🔍 AMPLIAR CAPTURA DE PAGO</Text>
                            </TouchableOpacity>
                          </View>
                        )}

                        {urlPropina && (
                          <View>
                            <Text style={{ color: DORADO, fontWeight: '900', fontSize: 11, marginBottom: 6 }}>🎁 COMPROBANTE DE PROPINA APARTE:</Text>
                            <TouchableOpacity onPress={() => setModalCapturaUrl(urlPropina)}>
                              <Image source={{ uri: urlPropina }} style={{ width: '100%', height: 160, borderRadius: 8, backgroundColor: '#000' }} resizeMode="contain" />
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={{ marginTop: 6, backgroundColor: '#78350F', borderWidth: 1, borderColor: DORADO, borderRadius: 8, paddingVertical: 7, alignItems: 'center' }}
                              onPress={() => setModalCapturaUrl(urlPropina)}
                            >
                              <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 11 }}>🔍 AMPLIAR CAPTURA DE PROPINA</Text>
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>
                    );
                  })()}
                  <TouchableOpacity
  style={[styles.boton, { backgroundColor: '#1F2937', borderWidth: 1, borderColor: DORADO, marginTop: 8 }]}
  onPress={() => {
    const cod3 = String(p.numero_pedido || p.id || '').slice(-3);
    const suc = sucursalesAdmin.find(s => Number(s.id) === Number(p.sucursal_id || 1))?.nombre || 'Sede Principal';
    const dt = p.creado_en ? new Date(p.creado_en) : new Date();
    const fechaStr = dt.toLocaleDateString('es-PE') + ' ' + dt.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
    const nomCli = p.perfiles?.nombre || p.cliente_nombre || 'Cliente';
    const esEfectivo = String(p.metodo_pago || '').toLowerCase().includes('efectivo');
    const pagoBadge = esEfectivo ? '[ COBRO EN EFECTIVO ]' : '[ PREPAGO ]';
    const items = Array.isArray(p.pedido_detalles) ? p.pedido_detalles : [];
    const lineasItems = items.map(d => {
      const nom = d.nombre_item || d.productos?.nombre || d.nombre || 'Item';
      const sub = Number(d.subtotal || (Number(d.precio_unitario || 0) * Number(d.cantidad || 1))).toFixed(2);
      return `${d.cantidad}x ${nom}  S/${sub}`;
    }).join('\n');
    const qrUrl = 'https://api.qrserver.' + 'com/v1/create-qr-code/?size=150x150&data=' + encodeURIComponent(String(p.numero_pedido || p.id));
      + `<h2 style="margin:2px 0;">CLUB SAZÓN #${cod3}</h2>`
      + `<div><b>${suc}</b></div>`
      + `<div style="font-size:11px;">${fechaStr}</div>`
      + `<hr/><div>Rider pickup code</div>`
      + `<img src="${qrUrl}" style="width:130px;height:130px;margin:4px 0;"/>`
      + `<div><b>PIN: ${p.numero_pedido || ''}</b></div>`
      + `<hr/><div>Cliente:</div><div style="font-size:15px;"><b>${nomCli}</b></div>`
      + `<div style="border:2px solid #000;padding:3px;margin:6px 0;font-weight:bold;">${pagoBadge}</div>`
      + `<div>${items.length} Artículos · <b>Total: S/ ${Number(p.total || 0).toFixed(2)}</b></div>`
      + `<hr/><div style="text-align:left;white-space:pre-wrap;font-size:11px;">${lineasItems}</div>`
      + `<hr/><div style="text-align:left;font-size:10px;">Dir: ${String(p.direccion || '').split('|')[0]}<br/>Tel: ${telCli}</div>`
      + `</body></html>`;
    Linking.openURL('rawbt:data:text/html;charset=utf-8,' + encodeURIComponent(html));
  }}
>
  <Text style={[styles.textoBoton, { color: DORADO }]}>🖨️ IMPRIMIR TICKET 58MM</Text>
</TouchableOpacity>

                    {!!telCli && (
                      <TouchableOpacity style={[styles.boton, { backgroundColor: '#0F766E', marginTop: 8 }]} onPress={() => { if (typeof window !== 'undefined') window.open(`https://wa.me{telCli}`, '_blank'); }}>
                        <Text style={styles.textoBoton}>💬 WHATSAPP AL CLIENTE</Text>
                      </TouchableOpacity>
                    )}
                                  {paso && (
                      <TouchableOpacity
                        style={[styles.boton, { backgroundColor: paso.color, marginTop: 8 }]}
                        onPress={async () => {
                          try {
                            const sbUrl = 'https://pripxtsriyxhafevokjg.supabase.co/rest/v1';
                            const sbKey = 'sb_publishable_ShY2V3Oh7gB4ZHSBzI5o_Q_GSMxzmds';
                            const hdrs = { 'Content-Type': 'application/json', apikey: sbKey, Authorization: `Bearer ${sbKey}`, Prefer: 'return=minimal' };
                            const bodyPatch = { estado: paso.next };
                            if (paso.next === 'Completado') bodyPatch.estado_rider = 'Entregado';
                            const r = await fetch(`${sbUrl}/pedidos?id=eq.${p.id}`, {
                              method: 'PATCH',
                              headers: hdrs,
                              body: JSON.stringify(bodyPatch)
                            });
                            if (!r.ok) throw new Error('Error al actualizar pedido');
                                                        const ptsDetalles = Array.isArray(p.pedido_detalles)
                              ? p.pedido_detalles.reduce((acc, d) => {
                                  const prod = catalogo.find(x => x.id === d.producto_id || (x.nombre || '').toLowerCase() === (d.nombre_item || d.nombre || '').toLowerCase());
                                  const ptsUnit = Number(d.puntos_otorga ?? prod?.puntos_otorga ?? 0);
                                  return acc + ptsUnit * Number(d.cantidad || 1);
                                }, 0)
                              : 0;
                            const ptsAcreditar = Number(p.puntos_ganados || 0) > 0 ? Number(p.puntos_ganados) : ptsDetalles;
                            if (paso.next === 'Completado' && p.cliente_id && ptsAcreditar > 0) {
                              const cli = clientes.find(x => x.id === p.cliente_id);
                              if (cli) {
                                await fetch(`${sbUrl}/perfiles?id=eq.${p.cliente_id}`, {
                                  method: 'PATCH',
                                  headers: hdrs,
                                  body: JSON.stringify({ puntos: Number(cli.puntos || 0) + ptsAcreditar })
                                });
                              }
                            }
                            
                            await recargar();
                            await cargarTablas();
                            mostrarAviso('✅ Estado actualizado', `Pedido ${p.numero_pedido} → ${paso.next}`);
                          } catch (e) {
                            mostrarAviso('Error', e.message);
                          }
                        }}
                      >
                        <Text style={styles.textoBoton}>{paso.texto}</Text>
                      </TouchableOpacity>
                    )}
                                      {p.estado !== 'Cancelado' && (!sucursalTablet || p.estado === 'Pendiente') && (

                      <TouchableOpacity
                        style={[styles.boton, { backgroundColor: '#1F2937', borderWidth: 1, borderColor: '#4B5563', marginTop: 8 }]}
                                                onPress={() => confirmarEliminar(
                          'Cancelar / Devolver pedido',
                          `¿Cancelar el pedido ${p.numero_pedido}?\n\nSe descontarán automáticamente los puntos correspondientes a esta compra del saldo del cliente.`,
                          async () => {
                            const sbUrl = 'https://pripxtsriyxhafevokjg.supabase.co/rest/v1';
                            const sbKey = 'sb_publishable_ShY2V3Oh7gB4ZHSBzI5o_Q_GSMxzmds';
                            const hdrs = { 'Content-Type': 'application/json', apikey: sbKey, Authorization: `Bearer ${sbKey}`, Prefer: 'return=minimal' };
                            await fetch(`${sbUrl}/pedidos?id=eq.${p.id}`, {
                              method: 'PATCH',
                              headers: hdrs,
                              body: JSON.stringify({ estado: 'Cancelado', estado_rider: 'Cancelado' })
                            });
                                                        const cliId = p.cliente_id || p.usuario_id || p.perfiles?.id || clientes.find(x => x.telefono && x.telefono === p.perfiles?.telefono)?.id;
                            let ptsDescontados = 0;
                            if (cliId) {
                              const ptsDetalles = Array.isArray(p.pedido_detalles)
                                ? p.pedido_detalles.reduce((acc, d) => {
                                    const nomDet = String(d.nombre_item || d.productos?.nombre || d.nombre || d.titulo || '').trim().toLowerCase();
                                    const prod = catalogo.find(x => x.id === d.producto_id || String(x.nombre || '').trim().toLowerCase() === nomDet);
                                    const ptsUnit = Number(d.puntos_otorga ?? prod?.puntos_otorga ?? 0);
                                    return acc + ptsUnit * Number(d.cantidad || 1);
                                  }, 0)
                                : 0;
                              const ptsPedido = Number(p.puntos_ganados || 0) > 0 ? Number(p.puntos_ganados) : (ptsDetalles > 0 ? ptsDetalles : Math.floor(Number(p.total || 0)));
                              if (ptsPedido > 0) {
                                const resCli = await fetch(`${sbUrl}/perfiles?id=eq.${cliId}&select=puntos`, {
                                  headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` }
                                });
                                const arrCli = resCli.ok ? await resCli.json() : [];
                                const ptsActual = Number(arrCli.at(0)?.puntos || 0);
                                const nuevoSaldo = Math.max(0, ptsActual - ptsPedido);
                                ptsDescontados = ptsActual - nuevoSaldo;
                                await fetch(`${sbUrl}/perfiles?id=eq.${cliId}`, {
                                  method: 'PATCH',
                                  headers: hdrs,
                                  body: JSON.stringify({ puntos: nuevoSaldo })
                                });
                              }
                            }
                            
                            await recargar();
                            await cargarTablas();
                            mostrarAviso(
                              '✅ Pedido cancelado',
                              ptsDescontados > 0
                                ? `Se canceló ${p.numero_pedido} y se descontaron -${ptsDescontados} pts al cliente.`
                                : `El pedido ${p.numero_pedido} fue cancelado.`
                            );
                          }
                        )}
                                                  
                      >
                        <Text style={styles.textoBoton}>✕ CANCELAR / DEVOLVER PEDIDO</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                );
              })
            )}
          </View>
        );
      })()}
        
      {sec === 'platos' && (
        <View>
          <View style={[styles.tarjetaPedido, { borderColor: BORDE, marginBottom: 12 }]}>
            <Text style={[styles.nombreProducto, { color: DORADO, marginBottom: 6 }]}>CATEGORÍAS DEL MENÚ</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput style={[styles.campo, { flex: 1, marginBottom: 0 }]} placeholder="Ej: Desayunos, Bebidas, Combos..." placeholderTextColor="#6B7280" value={nuevaCatTexto} onChangeText={setNuevaCatTexto} />
              <TouchableOpacity style={[styles.boton, { marginTop: 0, paddingHorizontal: 14 }]} onPress={agregarCategoriaAdmin}>
                <Text style={styles.textoBoton}>+ CREAR</Text>
              </TouchableOpacity>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
              {catsDisponibles.map(catItem => (
                <View key={catItem} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#1F2937', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5, gap: 6 }}>
                  <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '700' }}>{catItem}</Text>
                  <TouchableOpacity onPress={() => confirmarEliminar('Eliminar categoría', `¿Quitar "${catItem}"?`, () => eliminarCategoriaAdmin(catItem))}>
                    <Text style={{ color: '#FCA5A5', fontWeight: '900', fontSize: 12 }}>✕</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          </View>

          <TouchableOpacity style={styles.boton} onPress={() => setEditProd({ nombre: '', descripcion: '', categoria: catsDisponibles.at(0) || 'Platos', precio: '', puntos_otorga: '10', imagen_url: '', activo: true })}>
            <Text style={styles.textoBoton}>+ NUEVO PLATO</Text>
          </TouchableOpacity>
                                    <Modal visible={Boolean(editProd)} transparent animationType="fade">
            <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: 14 }}>
              <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}>
                {editProd && (
                  <View style={[styles.tarjetaPedido, { borderColor: DORADO, borderWidth: 2, backgroundColor: '#111827' }]}>
                    <Text style={{ color: DORADO, fontWeight: '900', fontSize: 15, marginBottom: 10, textAlign: 'center' }}>
                      {editProd.id ? '✏️ EDITAR PRODUCTO' : '➕ NUEVO PRODUCTO / COMBO'}
                    </Text>

                    <TextInput
                      style={styles.campo}
                      placeholder="Nombre del plato o combo"
                      placeholderTextColor="#6B7280"
                      value={editProd.nombre || ''}
                      onChangeText={(v) => setEditProd({ ...editProd, nombre: v })}
                    />

                    <TextInput
                      style={[styles.campo, { minHeight: 55 }]}
                      placeholder="Descripción e ingredientes"
                      placeholderTextColor="#6B7280"
                      multiline
                      value={editProd.descripcion || ''}
                      onChangeText={(v) => setEditProd({ ...editProd, descripcion: v })}
                    />

                    <Text style={{ color: '#9CA3AF', fontSize: 11, fontWeight: '800', marginBottom: 4 }}>ELIGE CATEGORÍA:</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                      {catsDisponibles.map((c) => {
                        const activa = editProd.categoria === c;
                        return (
                          <TouchableOpacity
                            key={c}
                            onPress={() => setEditProd({ ...editProd, categoria: c })}
                            style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: activa ? ROJO : '#1F2937', borderWidth: 1, borderColor: activa ? DORADO : '#374151' }}
                          >
                            <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 11 }}>{c}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    <Text style={{ color: '#9CA3AF', fontSize: 11, fontWeight: '800', marginBottom: 4 }}>TURNO DISPONIBLE:</Text>
                    <View style={{ flexDirection: 'row', gap: 6, marginBottom: 10 }}>
                      {[
                        { id: 'Ambos', label: 'AMBOS TURNOS' },
                        { id: 'Dia', label: '☀️ DÍA' },
                        { id: 'Noche', label: '🌙 NOCHE' }
                      ].map((t) => {
                        const actT = (editProd.turno || 'Ambos') === t.id;
                        return (
                          <TouchableOpacity
                            key={t.id}
                            onPress={() => setEditProd({ ...editProd, turno: t.id })}
                            style={{ flex: 1, paddingVertical: 8, borderRadius: 8, backgroundColor: actT ? '#16A34A' : '#1F2937', borderWidth: 1, borderColor: actT ? '#FFF' : '#374151', alignItems: 'center' }}
                          >
                            <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 10 }}>{t.label}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    <TextInput
                      style={styles.campo}
                      placeholder="Precio S/"
                      placeholderTextColor="#6B7280"
                      keyboardType="numeric"
                      value={String(editProd.precio ?? '')}
                      onChangeText={(v) => setEditProd({ ...editProd, precio: v })}
                    />

                    <TouchableOpacity
                      style={[styles.boton, { backgroundColor: '#1E293B', borderWidth: 1, borderColor: DORADO }]}
                      onPress={() => {
                        if (typeof document !== 'undefined') {
                          const input = document.createElement('input');
                          input.type = 'file';
                          input.accept = 'image/*';
                          input.onchange = async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            setSubiendoImg(true);
                            try {
                              const nombreArchivo = `plato_${Date.now()}_${file.name.replace(/[^a-zA-Z0-9.]/g, '_')}`;
                              const upRes = await fetch(`${SUPABASE_URL}/storage/v1/object/productos/${nombreArchivo}`, {
                                method: 'POST',
                                headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, 'Content-Type': file.type || 'image/jpeg' },
                                body: file
                              });
                              if (upRes.ok) {
                                setEditProd((prev) => ({ ...prev, imagen_url: `${SUPABASE_URL}/storage/v1/object/public/productos/${nombreArchivo}` }));
                                mostrarAviso('Foto lista', 'Imagen subida correctamente.');
                              } else {
                                const reader = new FileReader();
                                reader.onload = () => {
                                  setEditProd((prev) => ({ ...prev, imagen_url: reader.result }));
                                  mostrarAviso('Foto cargada', 'Imagen lista para guardar.');
                                };
                                reader.readAsDataURL(file);
                              }
                            } catch (err) {
                              mostrarAviso('Error', err.message);
                            }
                            setSubiendoImg(false);
                          };
                          input.click();
                        }
                      }}
                    >
                      <Text style={styles.textoBoton}>{subiendoImg ? 'SUBIENDO FOTO...' : '📷 SUBIR FOTO DESDE GALERÍA'}</Text>
                    </TouchableOpacity>

                    <TextInput
                      style={styles.campo}
                      placeholder="O pega URL de imagen (opcional)"
                      placeholderTextColor="#6B7280"
                      value={editProd.imagen_url || ''}
                      onChangeText={(v) => setEditProd({ ...editProd, imagen_url: v })}
                    />

                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                      <TouchableOpacity style={[styles.boton, { flex: 1, backgroundColor: '#374151' }]} onPress={() => setEditProd(null)}>
                        <Text style={styles.textoBoton}>CANCELAR</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.boton, { flex: 1.5 }]}
                        onPress={async () => {
                          if (!editProd.nombre?.trim()) return mostrarAviso('Falta nombre', 'Escribe el nombre.');
                          if (!editProd.categoria) return mostrarAviso('Falta categoría', 'Elige una categoría.');
                          if (!editProd.precio) return mostrarAviso('Falta precio', 'Escribe el precio en S/.');

                          try {
                            const sucId = editProd.sucursal_id ?? (sucursalesAdmin?.[0]?.id ? Number(sucursalesAdmin[0].id) : 1);
                            const datosPlato = {
                              nombre: editProd.nombre.trim(),
                              descripcion: (editProd.descripcion || '').trim(),
                              categoria: editProd.categoria,
                              precio: Number(editProd.precio),
                              imagen_url: editProd.imagen_url || '',
                              disponible: true,
                              turno: editProd.turno || 'Ambos',
                              sucursal_id: sucId
                            };

                            const url = editProd.id
                              ? `${SUPABASE_URL}/rest/v1/productos?id=eq.${editProd.id}`
                              : `${SUPABASE_URL}/rest/v1/productos`;

                            const res = await fetch(url, {
                              method: editProd.id ? 'PATCH' : 'POST',
                              headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
                              body: JSON.stringify(datosPlato)
                            });

                            if (res.ok) {
                              setEditProd(null);
                              cargarTablas();
                              mostrarAviso('Guardado', 'Producto guardado correctamente.');
                            } else {
                              mostrarAviso('Error Supabase', await res.text());
                            }
                          } catch (e) {
                            mostrarAviso('Error', e.message);
                          }
                        }}
                      >
                        <Text style={styles.textoBoton}>GUARDAR PRODUCTO</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </ScrollView>
            </View>
          </Modal>

                      {catalogo.map(p => (
            <View key={p.id} style={styles.tarjetaPedido}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                {!!p.imagen_url && <Image source={{ uri: p.imagen_url }} style={{ width: 54, height: 54, borderRadius: 10 }} />}
                <View style={{ flex: 1 }}>
                  <Text style={styles.nombreProducto}>{p.nombre}</Text>
                  <Text style={styles.descripcionPedido}>{p.categoria} • S/ {Number(p.precio).toFixed(2)} • +{p.puntos_otorga} pts</Text>
                </View>
                <TouchableOpacity style={{ backgroundColor: '#1D4ED8', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }} onPress={() => setEditProd(p)}>
                  <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '800' }}>Editar</Text>
                </TouchableOpacity>
                <TouchableOpacity style={{ backgroundColor: '#991B1B', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }} onPress={() => confirmarEliminar('Eliminar producto', `¿Eliminar "${p.nombre}"?`, () => eliminarPlatoAdmin(p.id))}>
                  <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '800' }}>Eliminar</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      )}

      {(sec === 'promos' || sec === 'ofertas' || sec === 'novedades') && (() => {
        const tipoActual = sec === 'ofertas' ? 'oferta' : sec === 'novedades' ? 'novedad' : 'promo';
        const tituloSec = sec === 'ofertas' ? 'OFERTAS' : sec === 'novedades' ? 'NOVEDADES' : 'PROMOCIONES';
        const listaFiltrada = promos.filter(pr => {
          const t = String(pr.tipo || '').toLowerCase();
          if (tipoActual === 'oferta') return t === 'oferta';
          if (tipoActual === 'novedad') return t === 'novedad';
          return t !== 'oferta' && t !== 'novedad';
        });
        return (
          <View>
            <TouchableOpacity style={styles.boton} onPress={() => setEditPromo({ titulo: '', descripcion: '', tipo: tipoActual, descuento_porcentaje: '15', precio_promo: '', imagen_url: '', activa: true })}>
              <Text style={styles.textoBoton}>+ NUEVA {tituloSec.slice(0, -1)}</Text>
            </TouchableOpacity>
            {editPromo && (
              <View style={[styles.tarjetaPedido, { marginTop: 10, borderColor: DORADO }]}>
                <TextInput style={styles.campo} placeholder="Título" placeholderTextColor="#6B7280" value={editPromo.titulo} onChangeText={v => setEditPromo({ ...editPromo, titulo: v })} />
                <TextInput style={styles.campo} placeholder="Descripción" placeholderTextColor="#6B7280" value={editPromo.descripcion} onChangeText={v => setEditPromo({ ...editPromo, descripcion: v })} />
                <TextInput style={styles.campo} placeholder="Precio S/ (opcional)" placeholderTextColor="#6B7280" keyboardType="numeric" value={String(editPromo.precio_promo || '')} onChangeText={v => setEditPromo({ ...editPromo, precio_promo: v })} />
                <TouchableOpacity style={[styles.boton, { backgroundColor: '#1E293B', marginBottom: 8 }]} onPress={() => manejarSubida(url => setEditPromo({ ...editPromo, imagen_url: url }))} disabled={subiendoImg}>
                  <Text style={styles.textoBoton}>{subiendoImg ? 'SUBIENDO...' : '📷 SUBIR FOTO DESDE GALERÍA'}</Text>
                </TouchableOpacity>
                <TextInput style={styles.campo} placeholder="O pega URL de imagen (opcional)" placeholderTextColor="#6B7280" value={editPromo.imagen_url} onChangeText={v => setEditPromo({ ...editPromo, imagen_url: v })} />
                <TouchableOpacity style={styles.boton} onPress={async () => { await guardarPromoAdmin({ ...editPromo, tipo: tipoActual }); setEditPromo(null); await cargarTablas(); mostrarAviso('Guardado', 'Publicación actualizada.'); }}>
                  <Text style={styles.textoBoton}>GUARDAR</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.boton, styles.botonSecundario]} onPress={() => setEditPromo(null)}>
                  <Text style={styles.textoBotonSecundario}>Cancelar</Text>
                </TouchableOpacity>
              </View>
            )}
            {listaFiltrada.length === 0 ? <View style={styles.tarjetaVacia}><Text style={styles.textoVacio}>No hay registros en {tituloSec}.</Text></View> : listaFiltrada.map(pr => (
              <View key={pr.id} style={styles.tarjetaPedido}>
                {!!pr.imagen_url && <Image source={{ uri: pr.imagen_url }} style={{ width: '100%', height: 120, borderRadius: 10, marginBottom: 8 }} />}
                <Text style={styles.nombreProducto}>{pr.titulo}</Text>
                <Text style={styles.descripcionPedido}>{pr.descripcion}</Text>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                  <TouchableOpacity style={{ backgroundColor: '#1D4ED8', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }} onPress={() => setEditPromo(pr)}>
                    <Text style={{ color: '#FFF', fontSize: 11 }}>Editar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={{ backgroundColor: '#991B1B', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }} onPress={() => confirmarEliminar('Eliminar', `¿Eliminar "${pr.titulo}"?`, () => eliminarPromoAdmin(pr.id))}>
                    <Text style={{ color: '#FFF', fontSize: 11 }}>Eliminar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        );
      })()}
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
                        <Text style={styles.descripcionPedido}>Código: CNJ-{String(cj.codigo_canje || cj.id || '').replace(/\D/g, '').slice(-6).padStart(6, '0')} · Puntos: -{cj.puntos_usados || recObj.puntos_requeridos || 0} pts</Text>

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
                  </View>
                ))}
              </View>
            )}
          </View>
        );
      })()}
                            {sec === 'riders' && (
        <View>
                  {/* INTERRUPTOR COMISIONES DELIVERY */}
          <View style={[styles.tarjetaPedido, { borderColor: comisionesActivas ? '#16A34A' : ROJO, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 14 }}>COMISIONES DELIVERY (RIDERS)</Text>
              <Text style={{ color: '#9CA3AF', fontSize: 11, marginTop: 2 }}>
                {comisionesActivas ? 'ACTIVO: Ganan envío + propinas' : 'APAGADO: Solo reciben propinas'}
              </Text>
            </View>
            <TouchableOpacity
              disabled={cargandoSwitchCom}
              onPress={toggleComisionesDelivery}
              style={{
                backgroundColor: comisionesActivas ? '#16A34A' : '#374151',
                paddingHorizontal: 16,
                paddingVertical: 10,
                borderRadius: 12
              }}
            >
              <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 12 }}>
                {cargandoSwitchCom ? '...' : comisionesActivas ? 'ON' : 'OFF'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.tarjetaPedido}>
            <Text style={styles.nombreProducto}>REGISTRAR NUEVO MOTORIZADO</Text>
            <TextInput style={styles.campo} placeholder="Nombre completo" placeholderTextColor="#6B7280" value={nuevoRider.nombre_completo} onChangeText={v => setNuevoRider({ ...nuevoRider, nombre_completo: v })} />
            <TextInput style={styles.campo} placeholder="Teléfono" placeholderTextColor="#6B7280" keyboardType="phone-pad" value={nuevoRider.telefono} onChangeText={v => setNuevoRider({ ...nuevoRider, telefono: v })} />
            <TextInput style={styles.campo} placeholder="Contraseña de acceso" placeholderTextColor="#6B7280" value={nuevoRider.password} onChangeText={v => setNuevoRider({ ...nuevoRider, password: v })} />
            <TextInput style={styles.campo} placeholder="Horario asignado" placeholderTextColor="#6B7280" value={nuevoRider.direccion_predeterminada} onChangeText={v => setNuevoRider({ ...nuevoRider, direccion_predeterminada: v })} />
            <TouchableOpacity style={styles.boton} onPress={async () => { try { await crearMotorizadoAdmin(nuevoRider); setNuevoRider({ nombre_completo: '', telefono: '', password: '', direccion_predeterminada: 'Lun a Dom: 12:00 pm - 10:00 pm' }); await cargarTablas(); mostrarAviso('Creado', 'Motorizado registrado.'); } catch (e) { mostrarAviso('Error', e.message); } }}>
              <Text style={styles.textoBoton}>CREAR MOTORIZADO</Text>
            </TouchableOpacity>
          </View>
                    {riders.map(r => {
            const pedidosRider = pedidos.filter(p => p.rider_id === r.id && p.estado === 'Completado');
            const pedidosEfectivoRider = pedidosRider.filter(p => p.metodo_pago === 'Efectivo');
            const pendientesEfectivoRider = pedidosEfectivoRider.filter(p => p.estado_rider !== 'Liquidado en caja');
            const efectivoRestante = pendientesEfectivoRider.reduce((acc, p) => acc + Number(p.total || 0), 0);
            const efectivoYaEntregado = pedidosEfectivoRider
              .filter(p => p.estado_rider === 'Liquidado en caja')
              .reduce((acc, p) => acc + Number(p.total || 0), 0);
            const sueldoTotalRider = pedidosRider.reduce(
              (acc, p) => acc + Number(p.costo_delivery ?? cfg.tarifa_base ?? 4),
              0
            );
            const netoAPagar = sueldoTotalRider - efectivoRestante;
            const mostrarCalculo = !!pagoCalculadoRider[r.id];

            return (
              <View key={r.id} style={styles.tarjetaPedido}>
                <Text style={styles.nombreProducto}>{r.nombre_completo}</Text>
                <Text style={styles.descripcionPedido}>Tel: {r.telefono} · Clave: {r.password_hash}</Text>
                <TextInput
                  style={[styles.campo, { marginTop: 8 }]}
                  value={horariosEdit[r.id] !== undefined ? horariosEdit[r.id] : (r.direccion_predeterminada || '')}
                  onChangeText={v => setHorariosEdit({ ...horariosEdit, [r.id]: v })}
                />
             {sucursalesAdmin.length > 0 && (
               <View style={{ marginTop: 8 }}>
                 <Text style={{ color: '#9CA3AF', fontSize: 11, fontWeight: '800', marginBottom: 4 }}>📍 Sucursal asignada:</Text>
                 <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                   {sucursalesAdmin.map(s => {
                     const activa = Number(r.sucursal_id || 1) === Number(s.id);
                     return (
                       <TouchableOpacity
                         key={s.id}
                         style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, backgroundColor: activa ? '#16A34A' : '#1F2937', borderWidth: 1, borderColor: activa ? '#86EFAC' : BORDE }}
                         onPress={async () => {
                           await asignarSucursalUsuarioAdmin(r.id, s.id);
                           await cargarTablas();
                           mostrarAviso('Sucursal asignada', `${r.nombre_completo} asignado a ${s.nombre}.`);
                         }}
                       >
                         <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '900' }}>{activa ? '✅ ' : ''}{s.nombre}</Text>
                       </TouchableOpacity>
                     );
                   })}
                 </View>
               </View>
             )}
               
                <View style={{ backgroundColor: '#0B0C10', borderRadius: 12, padding: 10, marginTop: 8, borderWidth: 1, borderColor: BORDE }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <Text style={{ color: DORADO, fontSize: 12, fontWeight: '900' }}>💵 LIQUIDACIÓN DE EFECTIVO ({pendientesEfectivoRider.length} rest.)</Text>
                    <Text style={{ color: efectivoRestante > 0 ? '#EF4444' : '#22C55E', fontSize: 13, fontWeight: '900' }}>
                      Restante: S/ {efectivoRestante.toFixed(2)}
                    </Text>
                  </View>

                                      {(() => {
                      const pendientesEf = pedidosEfectivoRider.filter(p => p.estado_rider !== 'Liquidado en caja');
                      const entregadosEf = pedidosEfectivoRider.filter(p => p.estado_rider === 'Liquidado en caja');
                      if (pedidosEfectivoRider.length === 0) {
                        return <Text style={{ color: '#9CA3AF', fontSize: 11 }}>Sin cobros en efectivo registrados.</Text>;
                      }
                      const keyEf = `ef_${r.id}`;
                      const abiertoEf = Boolean(historialAbierto[keyEf]);
                      return (
                        <View>
                          {pendientesEf.map(p => (
                            <View key={p.id} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6, borderTopWidth: 1, borderTopColor: '#1F2937' }}>
                              <View style={{ flex: 1, paddingRight: 8 }}>
                                <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '800' }}>{p.numero_pedido} • S/ {Number(p.total || 0).toFixed(2)}</Text>
                                <Text style={{ color: '#EF4444', fontSize: 10, fontWeight: '700' }}>⏳ Pendiente en mano</Text>
                              </View>
                              <TouchableOpacity
                                style={{ backgroundColor: '#16A34A', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }}
                                onPress={async () => {
                                  try {
                                    const res = await fetch(`${SUPABASE_URL}/rest/v1/pedidos?id=eq.${p.id}`, {
                                      method: 'PATCH',
                                      headers: {
                                        'Content-Type': 'application/json',
                                        apikey: SUPABASE_KEY,
                                        Authorization: `Bearer ${SUPABASE_KEY}`,
                                        Prefer: 'return=minimal'
                                      },
                                      body: JSON.stringify({ estado_rider: 'Liquidado en caja' })
                                    });
                                    if (!res.ok) { const errTxt = await res.text(); throw new Error(errTxt || 'Error'); }
                                    await recargar();
                                    await cargarTablas();
                                    mostrarAviso('Efectivo descontado', `Se marcó ${p.numero_pedido} (S/ ${Number(p.total || 0).toFixed(2)}) como entregado.`);
                                  } catch (e) {
                                    mostrarAviso('Error', e.message);
                                  }
                                }}
                              >
                                <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '900' }}>✓ Efectivo entregado</Text>
                              </TouchableOpacity>
                            </View>
                          ))}

                          {entregadosEf.length > 0 && (
                            <View style={{ marginTop: 6, backgroundColor: '#111827', borderRadius: 8, borderWidth: 1, borderColor: BORDE, overflow: 'hidden' }}>
                              <TouchableOpacity
                                onPress={() => setHistorialAbierto(prev => ({ ...prev, [keyEf]: !prev[keyEf] }))}
                                style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 8 }}
                              >
                                <Text style={{ color: '#22C55E', fontSize: 11, fontWeight: '900' }}>📂 HISTORIAL EFECTIVO ENTREGADO ({entregadosEf.length})</Text>
                                <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '900' }}>{abiertoEf ? '▲' : '▼'}</Text>
                              </TouchableOpacity>
                              {abiertoEf && (
                                <View style={{ paddingHorizontal: 8, paddingBottom: 6 }}>
                                  {entregadosEf.map(p => (
                                    <View key={p.id} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 5, borderTopWidth: 0.5, borderTopColor: '#1F2937' }}>
                                      <Text style={{ color: '#E5E7EB', fontSize: 11, fontWeight: '700' }}>{p.numero_pedido} • S/ {Number(p.total || 0).toFixed(2)}</Text>
                                      <Text style={{ color: '#22C55E', fontSize: 10, fontWeight: '800' }}>✅ Entregado</Text>
                                    </View>
                                  ))}
                                </View>
                              )}
                            </View>
                          )}
                        </View>
                      );
                    })()}

                  <TouchableOpacity
                    style={[styles.boton, { backgroundColor: '#1D4ED8', marginTop: 10 }]}
                    onPress={() => setPagoCalculadoRider({ ...pagoCalculadoRider, [r.id]: !mostrarCalculo })}
                  >
                    <Text style={styles.textoBoton}>💰 {mostrarCalculo ? 'OCULTAR CÁLCULO DE PAGO' : 'CALCULAR PAGO'}</Text>
                  </TouchableOpacity>

                  {mostrarCalculo && (
                    <View style={{ backgroundColor: '#111827', borderRadius: 10, padding: 10, marginTop: 8, borderWidth: 1, borderColor: DORADO }}>
                      <Text style={{ color: DORADO, fontSize: 12, fontWeight: '900', marginBottom: 6 }}>
                        RESUMEN DE SUELDO — {r.nombre_completo.toUpperCase()}
                      </Text>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                        <Text style={{ color: '#D1D5DB', fontSize: 12 }}>(+) Sueldo acumulado ({pedidosRider.length} entregas):</Text>
                        <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '800' }}>S/ {sueldoTotalRider.toFixed(2)}</Text>
                      </View>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                        <Text style={{ color: '#86EFAC', fontSize: 12 }}>Efectivo ya entregado en caja:</Text>
                        <Text style={{ color: '#22C55E', fontSize: 12, fontWeight: '800' }}>S/ {efectivoYaEntregado.toFixed(2)}</Text>
                      </View>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                        <Text style={{ color: '#FCA5A5', fontSize: 12 }}>(-) Efectivo restante por entregar ({pendientesEfectivoRider.length} ped.):</Text>
                        <Text style={{ color: '#EF4444', fontSize: 12, fontWeight: '900' }}>- S/ {efectivoRestante.toFixed(2)}</Text>
                      </View>
                      <View style={{ height: 1, backgroundColor: BORDE, marginVertical: 6 }} />
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text style={{ color: DORADO, fontSize: 13, fontWeight: '900' }}>
                          {netoAPagar >= 0 ? 'NETO A PAGAR AL RIDER:' : 'SALDO QUE DEBE EL RIDER:'}
                        </Text>
                        <Text style={{ color: netoAPagar >= 0 ? '#22C55E' : '#EF4444', fontSize: 16, fontWeight: '900' }}>
                          S/ {Math.abs(netoAPagar).toFixed(2)}
                        </Text>
                      </View>
                    </View>
                  )}
                </View>

                <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                  <TouchableOpacity
                    style={[styles.boton, { flex: 1, backgroundColor: '#16A34A' }]}
                    onPress={async () => {
                      await actualizarHorarioMotorizado(r.id, horariosEdit[r.id] ?? r.direccion_predeterminada);
                      await cargarTablas();
                      mostrarAviso('Actualizado', 'Horario guardado.');
                    }}
                  >
                    <Text style={styles.textoBoton}>Guardar horario</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.boton, { backgroundColor: '#991B1B', paddingHorizontal: 14 }]}
                    onPress={() => confirmarEliminar('Eliminar motorizado', `¿Eliminar a "${r.nombre_completo}"?`, () => eliminarUsuarioAdmin(r.id))}
                  >
                    <Text style={styles.textoBoton}>Eliminar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
                    
        </View>
      )}
                                      {sec === 'sucursales' && (() => {
          const todosSuc = sucursalDetalle ? pedidos.filter(p => Number(p.sucursal_id || 1) === Number(sucursalDetalle.id) && p.estado !== 'Cancelado') : [];
          const pendientesSuc = todosSuc.filter(p => p.estado !== 'Completado');
          const saldoTotal = todosSuc.reduce((acc, p) => acc + Number(p.total || 0), 0);
          const saldoPendiente = pendientesSuc.reduce((acc, p) => acc + Number(p.total || 0), 0);
          const listaFiltrada = filtroTransSuc === 'pendientes' ? pendientesSuc : filtroTransSuc === 'completados' ? todosSuc.filter(p => p.estado === 'Completado') : todosSuc;
          const gruposDia = listaFiltrada.reduce((acc, p) => {
            const f = p.creado_en ? new Date(p.creado_en).toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric', month: 'long' }) : 'Sin fecha';
            if (!acc[f]) acc[f] = [];
            acc[f].push(p);
            return acc;
          }, {});
          return (
            <View>
              {!sucursalDetalle ? (
                <View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <Text style={[styles.titulo, { marginBottom: 0 }]}>SUCURSALES ({sucursalesAdmin.length})</Text>
                    <TouchableOpacity style={{ backgroundColor: '#16A34A', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 }} onPress={() => setMostrarFormSucursal(!mostrarFormSucursal)}>
                      <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '900' }}>{mostrarFormSucursal ? '✕ Cerrar' : '+ Nueva sucursal'}</Text>
                    </TouchableOpacity>
                  </View>
                  {mostrarFormSucursal && (
                    <View style={styles.tarjetaPedido}>
                      <Text style={[styles.nombreProducto, { marginBottom: 8 }]}>➕ CREAR NUEVA SUCURSAL</Text>
                      <TextInput style={styles.campo} placeholder="Nombre (ej: Sede Lurín)" placeholderTextColor="#6B7280" value={nuevaSucursal.nombre} onChangeText={v => setNuevaSucursal({ ...nuevaSucursal, nombre: v })} />
                      <TextInput style={styles.campo} placeholder="Dirección del local" placeholderTextColor="#6B7280" value={nuevaSucursal.direccion} onChangeText={v => setNuevaSucursal({ ...nuevaSucursal, direccion: v })} />
                      <TextInput style={styles.campo} placeholder="WhatsApp del local" placeholderTextColor="#6B7280" value={nuevaSucursal.telefono_whatsapp} onChangeText={v => setNuevaSucursal({ ...nuevaSucursal, telefono_whatsapp: v })} />
                      <TextInput style={styles.campo} placeholder="Número Yape de esta sede" placeholderTextColor="#6B7280" value={nuevaSucursal.yape} onChangeText={v => setNuevaSucursal({ ...nuevaSucursal, yape: v })} />
                      <TextInput style={styles.campo} placeholder="Número Plin de esta sede" placeholderTextColor="#6B7280" value={nuevaSucursal.plin} onChangeText={v => setNuevaSucursal({ ...nuevaSucursal, plin: v })} />
                      <TouchableOpacity style={[styles.boton, { backgroundColor: '#16A34A' }]} onPress={async () => { if (!nuevaSucursal.nombre.trim()) return mostrarAviso('Falta nombre', 'Escribe el nombre de la sucursal.'); await crearSucursalAdmin(nuevaSucursal); setNuevaSucursal({ nombre: '', direccion: '', telefono_whatsapp: '', yape: '', plin: '' }); setMostrarFormSucursal(false); await cargarTablas(); mostrarAviso('Sucursal creada', 'La nueva sede ya está lista.'); }}>
                        <Text style={styles.textoBoton}>🏪 GUARDAR SUCURSAL</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                  {sucursalesAdmin.map(s => {
                    const pedsSuc = pedidos.filter(p => Number(p.sucursal_id || 1) === Number(s.id) && p.estado !== 'Cancelado');
                    const totalSuc = pedsSuc.reduce((acc, p) => acc + Number(p.total || 0), 0);
                    return (
                      <TouchableOpacity key={s.id} style={[styles.tarjetaPedido, { borderColor: DORADO }]} onPress={() => { setSucursalDetalle(s); setVistaCarteraSuc('resumen'); setFiltroTransSuc('todos'); }}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                          <View style={{ flex: 1, paddingRight: 8 }}>
                            <Text style={styles.nombreProducto}>🏪 {s.nombre}</Text>
                            {!!s.direccion && <Text style={styles.descripcionPedido}>📍 {s.direccion}</Text>}
                            <Text style={{ color: '#9CA3AF', fontSize: 11, marginTop: 4 }}>{pedsSuc.length} pedidos · Toca para abrir Cartera</Text>
                          </View>
                          <View style={{ alignItems: 'flex-end' }}>
                            <Text style={{ color: DORADO, fontSize: 18, fontWeight: '900' }}>S/ {totalSuc.toFixed(2)}</Text>
                            <Text style={{ color: '#22C55E', fontSize: 12, fontWeight: '900', marginTop: 2 }}>Cartera →</Text>
                          </View>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ) : (
                <View>
                  <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }} onPress={() => vistaCarteraSuc === 'transacciones' ? setVistaCarteraSuc('resumen') : setSucursalDetalle(null)}>
                    <Text style={{ color: DORADO, fontSize: 14, fontWeight: '900' }}>← {vistaCarteraSuc === 'transacciones' ? `Volver a Cartera (${sucursalDetalle.nombre})` : 'Todas las sucursales'}</Text>
                  </TouchableOpacity>
                  {vistaCarteraSuc === 'resumen' ? (
                    <View>
                      <View style={[styles.tarjetaPedido, { borderColor: DORADO }]}>
                        <Text style={{ color: '#9CA3AF', fontSize: 12, fontWeight: '800' }}>Saldo actual · {sucursalDetalle.nombre}</Text>
                        <Text style={{ color: DORADO, fontSize: 32, fontWeight: '900', marginVertical: 4 }}>S/ {saldoTotal.toFixed(2)}</Text>
                        <Text style={{ color: '#9CA3AF', fontSize: 11 }}>Se incluyen pedidos pendientes: S/ {saldoPendiente.toFixed(2)}</Text>
                      </View>
                      <TouchableOpacity style={[styles.tarjetaPedido, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]} onPress={() => { setFiltroTransSuc('todos'); setVistaCarteraSuc('transacciones'); }}>
                        <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '900' }}>🧾 Ver transacciones por día ({todosSuc.length})</Text>
                        <Text style={{ color: DORADO, fontSize: 16, fontWeight: '900' }}>›</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={[styles.tarjetaPedido, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]} onPress={() => { setFiltroTransSuc('pendientes'); setVistaCarteraSuc('transacciones'); }}>
                        <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '900' }}>⏳ Transacciones pendientes ({pendientesSuc.length})</Text>
                        <Text style={{ color: DORADO, fontSize: 16, fontWeight: '900' }}>›</Text>
                      </TouchableOpacity>
<TouchableOpacity
  style={[styles.boton, { backgroundColor: '#1F2937', borderWidth: 1, borderColor: DORADO, marginTop: 6 }]}
  onPress={() => setEditandoSucursal(editandoSucursal ? null : {
    nombre: sucursalDetalle.nombre || '',
    direccion: sucursalDetalle.direccion || '',
    telefono_whatsapp: sucursalDetalle.telefono_whatsapp || '',
    yape: sucursalDetalle.yape || '',
    plin: sucursalDetalle.plin || '',
   pin_recepcion: sucursalDetalle.pin_recepcion || '',
  })}
>
  <Text style={[styles.textoBoton, { color: DORADO }]}>
    {editandoSucursal ? '✕ Cerrar edición' : '✏️ Editar sucursal'}
  </Text>
</TouchableOpacity>

{editandoSucursal && (
  <View style={[styles.tarjetaPedido, { marginTop: 8, borderColor: DORADO }]}>
    <Text style={[styles.nombreProducto, { marginBottom: 8 }]}>✏️ EDITAR {sucursalDetalle.nombre.toUpperCase()}</Text>
    <TextInput style={styles.campo} placeholder="Nombre de la sucursal" placeholderTextColor="#6B7280" value={editandoSucursal.nombre} onChangeText={v => setEditandoSucursal({ ...editandoSucursal, nombre: v })} />
    <TextInput style={styles.campo} placeholder="Dirección del local" placeholderTextColor="#6B7280" value={editandoSucursal.direccion} onChangeText={v => setEditandoSucursal({ ...editandoSucursal, direccion: v })} />
    <TextInput style={styles.campo} placeholder="WhatsApp del local (ej: 51999888777)" placeholderTextColor="#6B7280" value={editandoSucursal.telefono_whatsapp} onChangeText={v => setEditandoSucursal({ ...editandoSucursal, telefono_whatsapp: v })} />
    <TextInput style={styles.campo} placeholder="Número Yape de esta sede" placeholderTextColor="#6B7280" value={editandoSucursal.yape} onChangeText={v => setEditandoSucursal({ ...editandoSucursal, yape: v })} />
    <TextInput style={styles.campo} placeholder="Número Plin de esta sede" placeholderTextColor="#6B7280" value={editandoSucursal.plin} onChangeText={v => setEditandoSucursal({ ...editandoSucursal, plin: v })} />
   <TextInput style={styles.campo} placeholder="PIN Tablet Recepción (ej. 1234)" placeholderTextColor="#6B7280" keyboardType="numeric" maxLength={6} value={editandoSucursal.pin_recepcion || ''} onChangeText={(v) => setEditandoSucursal({ ...editandoSucursal, pin_recepcion: v })} />
                              <View style={{ backgroundColor: '#181C24', borderWidth: 1, borderColor: '#2D3545', borderRadius: 12, padding: 12, marginBottom: 10 }}>
                <Text style={{ color: DORADO, fontSize: 12, fontWeight: '900', marginBottom: 8 }}>
                  👤 CAJEROS DE ESTA SUCURSAL (TURNO TABLET)
                </Text>
                {cajerosSucursal.filter(c => String(c.sucursal_id) === String(sucursalDetalle.id)).map((c) => (
                  <View key={c.id} style={{ backgroundColor: '#12151C', padding: 10, borderRadius: 8, marginBottom: 8, borderWidth: 1, borderColor: '#2D3545' }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <View style={{ flex: 1, paddingRight: 6 }}>
                        <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 13 }}>{c.nombre_cajero}</Text>
                        <Text style={{ color: '#9CA3AF', fontSize: 11 }}>Usuario: {c.usuario} • Clave: {c.password}</Text>
                        <Text style={{ color: DORADO, fontSize: 11, fontWeight: '800', marginTop: 2 }}>
                          🕒 {c.turno_nombre || 'Turno Día'} ({c.turno_horario || '8:00am a 2:00pm'})
                        </Text>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 6 }}>
                        <TouchableOpacity
                          onPress={() => {
                            setEditandoCajeroId(c.id);
                            setNuevoCajero({
                              nombre: c.nombre_cajero,
                              usuario: c.usuario,
                              password: c.password,
                              turno_nombre: c.turno_nombre || 'Turno Día',
                              turno_horario: c.turno_horario || '8:00am a 2:00pm'
                            });
                          }}
                          style={{ backgroundColor: '#1E293B', paddingHorizontal: 9, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: DORADO }}
                        >
                          <Text style={{ color: DORADO, fontWeight: '900', fontSize: 11 }}>Editar</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={async () => {
                            await fetch(`${SUPABASE_URL}/rest/v1/cajeros_sucursal?id=eq.${c.id}`, {
                              method: 'DELETE',
                              headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
                            });
                            await cargarCajerosYCierres();
                          }}
                          style={{ backgroundColor: '#7F1D1D', paddingHorizontal: 9, paddingVertical: 6, borderRadius: 8 }}
                        >
                          <Text style={{ color: '#FCA5A5', fontWeight: '900', fontSize: 11 }}>Eliminar</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                ))}

                <Text style={{ color: '#9CA3AF', fontSize: 11, fontWeight: '800', marginTop: 4, marginBottom: 6 }}>
                  {editandoCajeroId ? '✏️ Editando cajero seleccionado:' : '➕ Nuevo cajero:'}
                </Text>
                <TextInput style={styles.campo} placeholder="Nombre del cajero (ej. María López)" placeholderTextColor="#6B7280" value={nuevoCajero.nombre} onChangeText={(v) => setNuevoCajero({ ...nuevoCajero, nombre: v })} />
                <TextInput style={styles.campo} placeholder="Usuario único (ej. maria_lurin)" placeholderTextColor="#6B7280" autoCapitalize="none" value={nuevoCajero.usuario} onChangeText={(v) => setNuevoCajero({ ...nuevoCajero, usuario: v })} />
                <TextInput style={styles.campo} placeholder="Contraseña de turno" placeholderTextColor="#6B7280" value={nuevoCajero.password} onChangeText={(v) => setNuevoCajero({ ...nuevoCajero, password: v })} />

                <Text style={{ color: '#9CA3AF', fontSize: 11, fontWeight: '800', marginBottom: 6 }}>Selecciona el turno:</Text>
                <View style={{ flexDirection: 'row', gap: 6, marginBottom: 8 }}>
                  {[
                    { label: '☀️ Turno Día', defHora: '8:00am a 2:00pm' },
                    { label: '🌤️ Turno Tarde', defHora: '2:00pm a 8:00pm' },
                    { label: '🌙 Turno Noche', defHora: '8:00pm a 12:00am' }
                  ].map((tOp) => {
                    const activoT = nuevoCajero.turno_nombre === tOp.label;
                    return (
                      <TouchableOpacity
                        key={tOp.label}
                        onPress={() => setNuevoCajero({ ...nuevoCajero, turno_nombre: tOp.label, turno_horario: tOp.defHora })}
                        style={{ flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center', backgroundColor: activoT ? DORADO : '#12151C', borderWidth: 1, borderColor: activoT ? DORADO : '#334155' }}
                      >
                        <Text style={{ color: activoT ? '#000' : '#FFF', fontSize: 10, fontWeight: '900' }}>{tOp.label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <TextInput
                  style={styles.campo}
                  placeholder="Horario del turno (ej. 8:00am a 2:00pm)"
                  placeholderTextColor="#6B7280"
                  value={nuevoCajero.turno_horario}
                  onChangeText={(v) => setNuevoCajero({ ...nuevoCajero, turno_horario: v })}
                />

                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {editandoCajeroId && (
                    <TouchableOpacity
                      onPress={() => {
                        setEditandoCajeroId(null);
                        setNuevoCajero({ nombre: '', usuario: '', password: '', turno_nombre: 'Turno Día', turno_horario: '8:00am a 2:00pm' });
                      }}
                      style={{ flex: 1, backgroundColor: '#1F2937', borderRadius: 10, paddingVertical: 10, alignItems: 'center' }}
                    >
                      <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 12 }}>Cancelar</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    onPress={async () => {
                      if (!nuevoCajero.nombre.trim() || !nuevoCajero.usuario.trim() || !nuevoCajero.password.trim()) {
                        return mostrarAviso('Faltan datos', 'Completa nombre, usuario y contraseña del cajero.');
                      }
                      const payload = {
                        sucursal_id: sucursalDetalle.id,
                        nombre_cajero: nuevoCajero.nombre.trim(),
                        usuario: nuevoCajero.usuario.trim().toLowerCase(),
                        password: nuevoCajero.password.trim(),
                        turno_nombre: nuevoCajero.turno_nombre || 'Turno Día',
                        turno_horario: nuevoCajero.turno_horario.trim() || '8:00am a 2:00pm',
                        activo: true
                      };
                      const url = editandoCajeroId
                        ? `${SUPABASE_URL}/rest/v1/cajeros_sucursal?id=eq.${editandoCajeroId}`
                        : `${SUPABASE_URL}/rest/v1/cajeros_sucursal`;
                      const r = await fetch(url, {
                        method: editandoCajeroId ? 'PATCH' : 'POST',
                        headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
                        body: JSON.stringify(payload)
                      });
                      if (r.ok) {
                        setEditandoCajeroId(null);
                        setNuevoCajero({ nombre: '', usuario: '', password: '', turno_nombre: 'Turno Día', turno_horario: '8:00am a 2:00pm' });
                        await cargarCajerosYCierres();
                        mostrarAviso('Listo', editandoCajeroId ? 'Turno y horario del cajero actualizados.' : 'Cajero agregado con su turno y horario.');
                      } else {
                        mostrarAviso('Error', 'Ese usuario ya existe o no se pudo guardar.');
                      }
                    }}
                    style={{ flex: 2, backgroundColor: '#1E293B', borderWidth: 1, borderColor: DORADO, borderRadius: 10, paddingVertical: 10, alignItems: 'center' }}
                  >
                    <Text style={{ color: DORADO, fontWeight: '900', fontSize: 12 }}>
                      {editandoCajeroId ? '💾 GUARDAR CAMBIOS DEL CAJERO' : '➕ AGREGAR CAJERO A ESTA SEDE'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>


                <View style={{ backgroundColor: '#181C24', borderWidth: 1, borderColor: '#2D3545', borderRadius: 12, padding: 12, marginBottom: 10 }}>
                <Text style={{ color: '#9CA3AF', fontSize: 11, fontWeight: '800', marginBottom: 6 }}>
                  {sucursalDetalle.latitud && sucursalDetalle.longitud
                    ? `✅ GPS del local fijado: ${Number(sucursalDetalle.latitud).toFixed(5)}, ${Number(sucursalDetalle.longitud).toFixed(5)}`
                    : '⚠️ Este local aún no tiene coordenadas GPS fijadas'}
                </Text>
                <TouchableOpacity
                  style={{ backgroundColor: '#1E293B', borderWidth: 1.5, borderColor: DORADO, borderRadius: 10, paddingVertical: 11, alignItems: 'center' }}
                  onPress={() => {
                    if (typeof navigator === 'undefined' || !navigator.geolocation) {
                      return mostrarAviso('GPS no disponible', 'Activa los permisos de ubicación en tu navegador o dispositivo.');
                    }
                    navigator.geolocation.getCurrentPosition(
                      async (pos) => {
                        const lat = pos.coords.latitude;
                        const lng = pos.coords.longitude;
                        try {
                          await fetch(`${SUPABASE_URL}/rest/v1/sucursales?id=eq.${sucursalDetalle.id}`, {
                            method: 'PATCH',
                            headers: {
                              apikey: SUPABASE_KEY,
                              Authorization: `Bearer ${SUPABASE_KEY}`,
                              'Content-Type': 'application/json'
                            },
                            body: JSON.stringify({ latitud: lat, longitud: lng })
                          });
                          setSucursalDetalle({ ...sucursalDetalle, latitud: lat, longitud: lng });
                          await cargarTablas();
                          mostrarAviso('📍 Ubicación guardada', `Coordenadas GPS del local actualizadas (${lat.toFixed(5)}, ${lng.toFixed(5)}).`);
                        } catch (e) {
                          mostrarAviso('Error', 'No se pudo guardar la ubicación GPS.');
                        }
                      },
                      () => mostrarAviso('Permiso requerido', 'Permite el acceso a tu ubicación GPS para fijar el local.'),
                      { enableHighAccuracy: true, timeout: 10000 }
                    );
                  }}
                >
                  <Text style={{ color: DORADO, fontWeight: '900', fontSize: 13 }}>📍 UBICACIÓN ACTUAL DEL LOCAL</Text>
                </TouchableOpacity>
              </View>

    <TouchableOpacity
      style={[styles.boton, { backgroundColor: '#16A34A' }]}
      onPress={async () => {
        if (!editandoSucursal.nombre.trim()) return mostrarAviso('Falta nombre', 'Escribe el nombre de la sucursal.');
        await actualizarSucursalAdmin(sucursalDetalle.id, {
          nombre: editandoSucursal.nombre.trim(),
          direccion: editandoSucursal.direccion.trim(),
          telefono_whatsapp: editandoSucursal.telefono_whatsapp.trim(),
          yape: editandoSucursal.yape.trim(),
          plin: editandoSucursal.plin.trim(),
         pin_recepcion: (editandoSucursal.pin_recepcion || '').trim() || null,
        });
        setSucursalDetalle({ ...sucursalDetalle, ...editandoSucursal });
        setEditandoSucursal(null);
        await cargarTablas();
        mostrarAviso('Sucursal actualizada', 'Los datos de la sede se guardaron correctamente.');
      }}
    >
      <Text style={styles.textoBoton}>💾 GUARDAR CAMBIOS</Text>
    </TouchableOpacity>
  </View>
)}

                      {Number(sucursalDetalle.id) !== 1 && (
                        <TouchableOpacity style={[styles.boton, { backgroundColor: '#991B1B', marginTop: 6 }]} onPress={() => confirmarEliminar('Eliminar sucursal', `¿Eliminar "${sucursalDetalle.nombre}"?`, async () => { await eliminarSucursalAdmin(sucursalDetalle.id); setSucursalDetalle(null); await cargarTablas(); })}>
                          <Text style={styles.textoBoton}>Eliminar sucursal</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  ) : (
                    <View>
                                          <View style={{ marginBottom: 10 }}>
                        <Text style={[styles.titulo, { marginBottom: 8 }]}>TRANSACCIONES</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                          <View style={{ flexDirection: 'row', gap: 8 }}>
                            {[{ id: 'todos', lbl: 'Todos' }, { id: 'completados', lbl: 'Completados' }, { id: 'pendientes', lbl: 'Pendientes' }].map(f => (
                              <TouchableOpacity key={f.id} style={{ paddingHorizontal: 14, paddingVertical: 7, borderRadius: 10, backgroundColor: filtroTransSuc === f.id ? DORADO : '#1F2937' }} onPress={() => setFiltroTransSuc(f.id)}>
                                <Text style={{ color: filtroTransSuc === f.id ? '#000000' : '#FFFFFF', fontSize: 12, fontWeight: '900' }}>{f.lbl}</Text>
                              </TouchableOpacity>
                            ))}
                          </View>
                        </ScrollView>
                      </View>

                      {Object.keys(gruposDia).length === 0 ? (
                        <View style={styles.tarjetaPedido}><Text style={{ color: '#9CA3AF', fontSize: 12 }}>Sin transacciones en este filtro.</Text></View>
                      ) : (
                        Object.entries(gruposDia).map(([fecha, listaDia]) => {
                          const totalDia = listaDia.reduce((acc, p) => acc + Number(p.total || 0), 0);
                          return (
                            <View key={fecha} style={styles.tarjetaPedido}>
                              <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '900', marginBottom: 6, textTransform: 'capitalize' }}>{fecha}</Text>
                              <View style={{ backgroundColor: '#1F2937', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                                <Text style={{ color: '#D1D5DB', fontSize: 12, fontWeight: '700' }}>Total del día</Text>
                                <Text style={{ color: DORADO, fontSize: 12, fontWeight: '900' }}>S/ {totalDia.toFixed(2)}</Text>
                              </View>
                              {listaDia.map((p, idx) => (
                                <View key={p.id} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderTopWidth: idx === 0 ? 0 : 1, borderTopColor: '#1F2937' }}>
                                  <View>
                                    <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '800' }}>{p.metodo_pago || 'Pedido'} · {p.estado}</Text>
                                    <Text style={{ color: '#9CA3AF', fontSize: 11, marginTop: 2 }}>{p.creado_en ? new Date(p.creado_en).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' }) : ''} · {p.numero_pedido}</Text>
                                  </View>
                                  <Text style={{ color: DORADO, fontSize: 15, fontWeight: '900' }}>S/ {Number(p.total || 0).toFixed(2)}</Text>
                                </View>
                              ))}
                            </View>
                          );
                        })
                      )}
                    </View>
                  )}
                </View>
              )}
            </View>
          );
        })()}

                  {sec === 'clientes' && (
        <View>
          <TextInput style={styles.campo} placeholder="Buscar cliente por nombre o teléfono..." placeholderTextColor="#6B7280" value={busqCli} onChangeText={setBusqCli} />
          {clientes.filter(c => (c.nombre_completo || '').toLowerCase().includes(busqCli.toLowerCase()) || (c.telefono || '').includes(busqCli)).map(c => {
            const pedsRider = pedidos.filter(p => p.rider_id === c.id && p.estado === 'Completado');
            const efectivoCaja = pedsRider.filter(p => p.metodo_pago === 'Efectivo' && p.estado_rider !== 'Liquidado en caja').reduce((a, p) => a + Number(p.total || 0), 0);
            return (
              <View key={c.id} style={styles.tarjetaPedido}>
                <Text style={styles.nombreProducto}>{c.nombre_completo} ({c.rol})</Text>
                <Text style={styles.descripcionPedido}>Tel: {c.telefono} • Puntos actuales: ★ {c.puntos || 0}</Text>
                {c.rol === 'repartidor' && (
                  <View style={{ backgroundColor: '#0B0C10', borderRadius: 10, padding: 10, marginTop: 8, borderWidth: 1, borderColor: BORDE }}>
                    <Text style={{ color: '#9CA3AF', fontSize: 12 }}>Efectivo recaudado en caja: <Text style={{ color: efectivoCaja > 0 ? '#EF4444' : '#22C55E', fontWeight: '900' }}>S/ {efectivoCaja.toFixed(2)}</Text></Text>
                    {efectivoCaja > 0 && (
                      <TouchableOpacity style={[styles.boton, { backgroundColor: '#16A34A', marginTop: 8 }]} onPress={async () => { await liquidarCajaRiderAdmin(c.id); await recargar(); mostrarAviso('Caja liquidada', `Se puso en S/ 0.00 la caja de ${c.nombre_completo}.`); }}>
                        <Text style={styles.textoBoton}>LIQUIDAR CAJA (PONER EN S/ 0.00)</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
                <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
                  {[50, 100, 500].map(pts => (
                    <TouchableOpacity key={pts} style={{ flex: 1, backgroundColor: '#1E1A10', borderWidth: 1, borderColor: DORADO, borderRadius: 8, paddingVertical: 8, alignItems: 'center' }} onPress={async () => { const nuevo = await recargarPuntosClienteAdmin(c.id, pts); await cargarTablas(); mostrarAviso('Puntos recargados', `Se sumaron +${pts} pts a ${c.nombre_completo}. Nuevo saldo: ${nuevo} pts.`); }}>
                      <Text style={{ color: DORADO, fontWeight: '900', fontSize: 11 }}>+{pts} pts</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                  <TextInput style={[styles.campo, { flex: 1, marginBottom: 0 }]} placeholder="Nueva contraseña" placeholderTextColor="#6B7280" value={clavesNuevas[c.id] || ''} onChangeText={v => setClavesNuevas({ ...clavesNuevas, [c.id]: v })} />
                  <TouchableOpacity style={[styles.boton, { marginTop: 0, paddingHorizontal: 14 }]} onPress={async () => { if (!clavesNuevas[c.id]) return; await cambiarClaveClienteAdmin(c.id, clavesNuevas[c.id]); setClavesNuevas({ ...clavesNuevas, [c.id]: '' }); await cargarTablas(); mostrarAviso('Clave actualizada', 'Contraseña cambiada.'); }}>
                    <Text style={styles.textoBoton}>Cambiar</Text>
                  </TouchableOpacity>
                </View>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                  <TouchableOpacity style={{ flex: 1, backgroundColor: '#374151', paddingVertical: 8, borderRadius: 8, alignItems: 'center' }} onPress={() => confirmarEliminar('Limpiar historial', `¿Borrar pedidos e historial de "${c.nombre_completo}"?`, async () => { await eliminarHistorialClienteAdmin(c.id); await recargar(); })}>
                    <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '800' }}>Borrar historial</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={{ flex: 1, backgroundColor: '#991B1B', paddingVertical: 8, borderRadius: 8, alignItems: 'center' }} onPress={() => confirmarEliminar('Eliminar cuenta', `¿Eliminar definitivamente a "${c.nombre_completo}"?`, async () => { await eliminarUsuarioAdmin(c.id); await recargar(); })}>
                    <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '800' }}>Eliminar usuario</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>
      )}

      {sec === 'pagos' && (
        <View style={styles.tarjetaPedido}>
          <Text style={styles.nombreProducto}>MÉTODOS DE PAGO DIGITAL</Text>
          <TextInput style={styles.campo} placeholder="Titular de cuenta" placeholderTextColor="#6B7280" value={cfg.titularLimpio} onChangeText={v => setCfg({ ...cfg, titularLimpio: v })} />
          <TouchableOpacity style={[styles.boton, { backgroundColor: '#7C3AED', marginBottom: 8 }]} onPress={() => manejarSubida(url => setCfg({ ...cfg, qr_yape: url }))} disabled={subiendoImg}>
            <Text style={styles.textoBoton}>{subiendoImg ? 'SUBIENDO...' : '📷 SUBIR QR YAPE DESDE GALERÍA'}</Text>
          </TouchableOpacity>
          <TextInput style={styles.campo} placeholder="URL QR Yape" placeholderTextColor="#6B7280" value={cfg.qr_yape} onChangeText={v => setCfg({ ...cfg, qr_yape: v })} />
          <TouchableOpacity style={[styles.boton, { backgroundColor: '#0284C7', marginBottom: 8 }]} onPress={() => manejarSubida(url => setCfg({ ...cfg, qr_plin: url }))} disabled={subiendoImg}>
            <Text style={styles.textoBoton}>{subiendoImg ? 'SUBIENDO...' : '📷 SUBIR QR PLIN DESDE GALERÍA'}</Text>
          </TouchableOpacity>
          <TextInput style={styles.campo} placeholder="URL QR Plin" placeholderTextColor="#6B7280" value={cfg.qr_plin} onChangeText={v => setCfg({ ...cfg, qr_plin: v })} />
          <TouchableOpacity style={styles.boton} onPress={async () => { await guardarConfigPagos(cfg); await recargar(); mostrarAviso('Guardado', 'Métodos de pago actualizados.'); }}>
            <Text style={styles.textoBoton}>GUARDAR MÉTODOS DE PAGO</Text>
          </TouchableOpacity>
        </View>
      )}
                          {sec === 'config' && (
        <View style={styles.tarjetaPedido}>
          <Text style={styles.nombreProducto}>CONFIGURACIÓN DEL LOCAL Y DELIVERY</Text>
          <TouchableOpacity
            style={[styles.boton, { backgroundColor: cfg.local_cerrado ? '#991B1B' : '#16A34A', marginBottom: 12 }]}
            onPress={async () => {
              const nuevoEstadoCerrado = !cfg.local_cerrado;
              const cfgActualizada = { ...cfg, local_cerrado: nuevoEstadoCerrado };
              setCfg(cfgActualizada);
              await guardarConfigPagos(cfgActualizada);
              await recargar();
              mostrarAviso(nuevoEstadoCerrado ? 'Local cerrado' : 'Local abierto', nuevoEstadoCerrado ? 'Los clientes verán aviso de local cerrado.' : 'El local está abierto y recibiendo pedidos.');
            }}
          >
            <Text style={styles.textoBoton}>{cfg.local_cerrado ? '🔴 LOCAL CERRADO (TOCA PARA ABRIR)' : '🟢 LOCAL ABIERTO (TOCA PARA CERRAR)'}</Text>
          </TouchableOpacity>
          <Text style={[styles.subtitulo, { marginBottom: 4 }]}>HORARIO DEL LOCAL (PERÚ 12H AM/PM):</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#9CA3AF', fontSize: 10, fontWeight: '800', marginBottom: 4 }}>APERTURA</Text>
              <TextInput style={styles.campo} placeholder="Ej: 12:00 PM" placeholderTextColor="#6B7280" value={cfg.hora_apertura} onChangeText={v => setCfg({ ...cfg, hora_apertura: v })} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#9CA3AF', fontSize: 10, fontWeight: '800', marginBottom: 4 }}>CIERRE</Text>
              <TextInput style={styles.campo} placeholder="Ej: 11:00 PM" placeholderTextColor="#6B7280" value={cfg.hora_cierre} onChangeText={v => setCfg({ ...cfg, hora_cierre: v })} />
            </View>
          </View>
          <Text style={[styles.subtitulo, { marginBottom: 4 }]}>TURNO DÍA (REPARTIDORES):</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#9CA3AF', fontSize: 10, fontWeight: '800', marginBottom: 4 }}>APERTURA DÍA</Text>
              <TextInput style={styles.campo} placeholder="Ej: 06:00 AM" placeholderTextColor="#6B7280" value={cfg.turno_dia_apertura} onChangeText={v => setCfg({ ...cfg, turno_dia_apertura: v })} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#9CA3AF', fontSize: 10, fontWeight: '800', marginBottom: 4 }}>CIERRE DÍA</Text>
              <TextInput style={styles.campo} placeholder="Ej: 12:00 PM" placeholderTextColor="#6B7280" value={cfg.turno_dia_cierre} onChangeText={v => setCfg({ ...cfg, turno_dia_cierre: v })} />
            </View>
          </View>
          <Text style={[styles.subtitulo, { marginBottom: 4 }]}>TURNO NOCHE (REPARTIDORES):</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#9CA3AF', fontSize: 10, fontWeight: '800', marginBottom: 4 }}>APERTURA NOCHE</Text>
              <TextInput style={styles.campo} placeholder="Ej: 07:00 PM" placeholderTextColor="#6B7280" value={cfg.turno_noche_apertura} onChangeText={v => setCfg({ ...cfg, turno_noche_apertura: v })} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#9CA3AF', fontSize: 10, fontWeight: '800', marginBottom: 4 }}>CIERRE NOCHE</Text>
              <TextInput style={styles.campo} placeholder="Ej: 12:00 AM" placeholderTextColor="#6B7280" value={cfg.turno_noche_cierre} onChangeText={v => setCfg({ ...cfg, turno_noche_cierre: v })} />
                            

            </View>
          </View>
          <Text style={[styles.subtitulo, { marginBottom: 4 }]}>UBICACIÓN Y TARIFA DELIVERY:</Text>
                                      <TouchableOpacity
            style={[styles.boton, { backgroundColor: '#0F766E', marginBottom: 8 }]}
            onPress={capturarUbicacionLocalGPS}
          >
            <Text style={styles.textoBoton}>📍 USAR UBICACIÓN ACTUAL DEL LOCAL (GPS)</Text>
          </TouchableOpacity>
          <TextInput style={styles.campo} placeholder="Latitud local" placeholderTextColor="#6B7280" value={cfg.local_lat} onChangeText={v => setCfg({ ...cfg, local_lat: v })} />
          <TextInput style={styles.campo} placeholder="Longitud local" placeholderTextColor="#6B7280" value={cfg.local_lng} onChangeText={v => setCfg({ ...cfg, local_lng: v })} />
          <TextInput style={styles.campo} placeholder="Tarifa base delivery S/" placeholderTextColor="#6B7280" keyboardType="numeric" value={cfg.tarifa_base} onChangeText={v => setCfg({ ...cfg, tarifa_base: v })} />
          <TextInput style={styles.campo} placeholder="Tarifa por km S/" placeholderTextColor="#6B7280" keyboardType="numeric" value={cfg.tarifa_km} onChangeText={v => setCfg({ ...cfg, tarifa_km: v })} />
          <Text style={[styles.subtitulo, { marginBottom: 4 }]}>PUNTOS POR ENTREGA PARA EL REPARTIDOR:</Text>
          <TextInput style={styles.campo} placeholder="Puntos por entrega (ej: 10)" placeholderTextColor="#6B7280" keyboardType="numeric" value={String(cfg.puntos_rider ?? '10')} onChangeText={v => setCfg({ ...cfg, puntos_rider: v })} />
          
                       <Text style={[styles.subtitulo, { marginTop: 10, marginBottom: 4 }]}>ACTUALIZACIÓN DE APP (.APK)</Text>
         <TextInput
           style={styles.campo}
           placeholder="Versión actual (ej: 1.0.0 o 1.0.1)"
           placeholderTextColor="#6B7280"
           value={cfg.version_app || '1.0.0'}
           onChangeText={v => setCfg({ ...cfg, version_app: v })}
         />
         <TextInput
           style={styles.campo}
           placeholder="Enlace descarga nueva versión (.apk)"
           placeholderTextColor="#6B7280"
           value={cfg.url_actualizacion || ''}
           onChangeText={v => setCfg({ ...cfg, url_actualizacion: v })}
         />
                                     <TouchableOpacity style={styles.boton} onPress={async () => {
              try {
                await guardarConfigPagos(cfg);
              } catch (_) {}
              try {
                if (cfg.local_lat && cfg.local_lng) {
                  const sbUrl = ['https:', '', 'prijxtrlryvhafwovkjg.supabase.co', 'rest', 'v1'].join('/');
                  const sbKey = 'sb_publishable_5hv2V3097gM4ZH08cI3o_Q_05WkzHds';
                                                      const sucId = (sucursalFiltroPed && sucursalFiltroPed !== 'todas') ? Number(sucursalFiltroPed) : (Number(cfg.id) || 1);
                  await fetch(`${sbUrl}/sucursales?id=eq.${sucId}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json', apikey: sbKey, Authorization: `Bearer ${sbKey}` },
                    body: JSON.stringify({ latitud: Number(cfg.local_lat), longitud: Number(cfg.local_lng) })
                  });
                }
                await recargar();
              } catch (_) {}
              return mostrarAviso('✅ Configuración guardada', 'Ubicación GPS y parámetros actualizados.');
            }}>


            <Text style={styles.textoBoton}>GUARDAR CONFIGURACIÓN</Text>
          </TouchableOpacity>
                          <TouchableOpacity
              style={[styles.boton, { backgroundColor: '#374151', marginTop: 10, borderWidth: 1, borderColor: '#6B7280' }]}
              onPress={() => confirmarEliminar(
                'Limpiar capturas viejas',
                '¿Eliminar de la base de datos y almacenamiento todas las capturas de pago con más de 30 días de antigüedad? Los pedidos y ventas se conservarán intactos.',
                async () => {
                  const sbUrl = 'https://pripxtsriyxhafevokjg.supabase.co/rest/v1';
                  const stUrl = 'https://pripxtsriyxhafevokjg.supabase.co/storage/v1';
                  const sbKey = 'sb_publishable_ShY2V3Oh7gB4ZHSBzI5o_Q_GSMxzmds';
                  const hdrs = { 'Content-Type': 'application/json', apikey: sbKey, Authorization: `Bearer ${sbKey}` };
                  const limiteIso = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
                  const resViejos = await fetch(`${sbUrl}/pedidos?created_at=lt.${limiteIso}&comprobante_url=not.is.null&select=id,comprobante_url`, { headers: hdrs });
                  const viejos = resViejos.ok ? await resViejos.json() : [];
                  if (viejos.length === 0) {
                    return mostrarAviso('Todo limpio', 'No hay capturas de pago con más de 30 días de antigüedad.');
                  }
                  const rutas = viejos
                    .map(x => {
                      const u = String(x.comprobante_url || '');
                      const idx = u.indexOf('/public/');
                      return idx !== -1 ? u.slice(idx + 8) : '';
                    })
                    .filter(Boolean);
                  for (const ruta of rutas) {
                    const sep = ruta.indexOf('/');
                    if (sep > 0) {
                      const bucket = ruta.slice(0, sep);
                      const file = ruta.slice(sep + 1);
                      await fetch(`${stUrl}/object/${bucket}/${file}`, { method: 'DELETE', headers: hdrs });
                    }
                  }
                  await fetch(`${sbUrl}/pedidos?created_at=lt.${limiteIso}&comprobante_url=not.is.null`, {
                    method: 'PATCH',
                    headers: hdrs,
                    body: JSON.stringify({ comprobante_url: null })
                  });
                  await recargar();
                  mostrarAviso('✅ Espacio liberado', `Se eliminaron ${viejos.length} capturas antiguas (+30 días) manteniendo todos tus registros de ventas.`);
                }
              )}
            >
              <Text style={styles.textoBoton}>🧹 LIMPIAR CAPTURAS VIEJAS (+30 DÍAS)</Text>
            </TouchableOpacity>
                
        </View>
      )}

        {sec === 'historial' && (() => {
          const ahoraLima = new Date(Date.now() - 5 * 3600 * 1000);
          const inicioHoyUtc = Date.UTC(ahoraLima.getUTCFullYear(), ahoraLima.getUTCMonth(), ahoraLima.getUTCDate(), 5, 0, 0);
          const msDia = 24 * 3600 * 1000;
          const inicioAyerUtc = inicioHoyUtc - msDia;
          const diaSem = ahoraLima.getUTCDay() === 0 ? 6 : ahoraLima.getUTCDay() - 1;
          const inicioSemanaUtc = inicioHoyUtc - diaSem * msDia;
          const inicioSemanaPasadaUtc = inicioSemanaUtc - 7 * msDia;
          const inicioMesUtc = Date.UTC(ahoraLima.getUTCFullYear(), ahoraLima.getUTCMonth(), 1, 5, 0, 0);
          const inicioMesPasadoUtc = Date.UTC(ahoraLima.getUTCFullYear(), ahoraLima.getUTCMonth() - 1, 1, 5, 0, 0);

          const baseSuc = (pedidos || []).filter(p => sucursalHistorial === 'todas' || String(p.sucursal_id ?? p.sucursal ?? '1') === String(sucursalHistorial));
          const validos = baseSuc.filter(p => p.estado === 'Completado');
          const tsP = (p) => new Date(p.creado_en).getTime();
          const vHoy = validos.filter(p => tsP(p) >= inicioHoyUtc);
          const vAyer = validos.filter(p => tsP(p) >= inicioAyerUtc && tsP(p) < inicioHoyUtc);
          const vEstaSem = validos.filter(p => tsP(p) >= inicioSemanaUtc);
          const vSemPas = validos.filter(p => tsP(p) >= inicioSemanaPasadaUtc && tsP(p) < inicioSemanaUtc);
          const vEsteMes = validos.filter(p => tsP(p) >= inicioMesUtc);
          const vMesPas = validos.filter(p => tsP(p) >= inicioMesPasadoUtc && tsP(p) < inicioMesUtc);

          const sumaV = (arr) => arr.reduce((a, p) => a + Number(p.total || 0), 0);
          const mapaV = {
            hoy: { titulo: 'Hoy', total: sumaV(vHoy), lista: vHoy },
            ayer: { titulo: 'Ayer', total: sumaV(vAyer), lista: vAyer },
            esta_semana: { titulo: 'Esta semana', total: sumaV(vEstaSem), lista: vEstaSem },
            semana_pasada: { titulo: 'Semana pasada', total: sumaV(vSemPas), lista: vSemPas },
            este_mes: { titulo: 'Este mes', total: sumaV(vEsteMes), lista: vEsteMes },
            mes_pasado: { titulo: 'Mes pasado', total: sumaV(vMesPas), lista: vMesPas },
          };
          const infoV = mapaV[periodoVenta] || mapaV.hoy;
          const ticketProm = infoV.lista.length > 0 ? infoV.total / infoV.lista.length : 0;
          const totYapePlin = infoV.lista.filter(p => /yape|plin/i.test(p.metodo_pago || '')).reduce((a, p) => a + Number(p.total || 0), 0);
          const totEfectivo = infoV.lista.filter(p => /efectivo/i.test(p.metodo_pago || '')).reduce((a, p) => a + Number(p.total || 0), 0);
          const totOtros = Math.max(0, infoV.total - totYapePlin - totEfectivo);
          const conteoPlatos = {};
          infoV.lista.forEach(p => {
            (Array.isArray(p.items) ? p.items : []).forEach(it => {
              const nm = it.nombre || it.titulo || '';
              if (nm) conteoPlatos[nm] = (conteoPlatos[nm] || 0) + Number(it.cantidad || 1);
            });
          });
          const topPlato = Object.entries(conteoPlatos).sort((a, b) => b[1] - a[1])[0];
          const listaFiltrada = infoV.lista.filter(p => {
            const q = busquedaHistorial.trim().toLowerCase();
            const okQ = !q || (p.numero_pedido || '').toLowerCase().includes(q) || (p.perfiles?.nombre_completo || '').toLowerCase().includes(q);
            const met = (p.metodo_pago || '').toLowerCase();
            const okM = metodoHistorial === 'todos' || (metodoHistorial === 'digital' && /yape|plin/.test(met)) || (metodoHistorial === 'efectivo' && /efectivo/.test(met));
            return okQ && okM;
          });
          return (
            <View>
                    {/* BOTÓN DESPLEGABLE CIERRE DE CAJA */}
            {!sucursalTablet && (
        <TouchableOpacity
          onPress={() => setVistaHistorial(vistaHistorial === 'cierre' ? 'ventas' : 'cierre')}
          style={{
            backgroundColor: vistaHistorial === 'cierre' ? ROJO : TARJETA,
            borderWidth: 1,
            borderColor: DORADO,
            paddingVertical: 12,
            borderRadius: 12,
            alignItems: 'center',
            marginBottom: 12
          }}
        >
          <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 13 }}>
            {vistaHistorial === 'cierre' ? '▲ OCULTAR CIERRE DE CAJA' : '📊 ABRIR CIERRE DE CAJA DIARIO'}
          </Text>
        </TouchableOpacity>
)}

                  {vistaHistorial === 'cierre' && (() => {
            const ultimoCierreLocal = cierresHistorial.find(c => String(c.sucursal_id) === String(sucursalCierre));
            const corteTurnoTs = ultimoCierreLocal?.cerrado_en ? new Date(ultimoCierreLocal.cerrado_en).getTime() : 0;

            const pedidosDiaSuc = (pedidos || []).filter((p) => {
              if (p.estado === 'Cancelado') return false;
              if (String(p.sucursal_id ?? '1') !== String(sucursalCierre)) return false;
              const tsPed = new Date(p.creado_en).getTime();
              if (corteTurnoTs > 0) return tsPed > corteTurnoTs;
              const fPeru = new Date(tsPed - 3 * 3600 * 1000).toISOString().split('T')[0];
              return fPeru === fechaCierre;
            });
                        let vEfectivo = 0, vYapePlin = 0, vTarjeta = 0, vPropinasDig = 0;
            const mapaRidersTurno = {};

            (pedidos || []).forEach((p) => {
              if (p.estado === 'Cancelado') return;
              if (String(p.sucursal_id ?? '1') !== String(sucursalCierre)) return;
              const tot = Number(p.total || 0);
              const met = (p.metodo_pago || '').toLowerCase();
              const tieneRider = Boolean(p.rider_id || p.rider_nombre);
              if (met.includes('efectivo') && tieneRider && !p.efectivo_rendido) {
                const rKey = String(p.rider_id || p.rider_nombre);
                if (!mapaRidersTurno[rKey]) {
                  mapaRidersTurno[rKey] = {
                    key: rKey,
                    rider_id: p.rider_id || null,
                    nombre: p.rider_nombre || 'Motorizado',
                    debe: 0,
                    pedidos: 0,
                    idsPedidos: []
                  };
                }
                mapaRidersTurno[rKey].debe += tot;
                mapaRidersTurno[rKey].pedidos += 1;
                if (p.id) mapaRidersTurno[rKey].idsPedidos.push(p.id);
              }
            });

            pedidosDiaSuc.forEach((p) => {
              const tot = Number(p.total || 0);
              const prop = Number(p.propina || 0);
              const met = (p.metodo_pago || '').toLowerCase();
              const tieneRider = Boolean(p.rider_id || p.rider_nombre);

              if (met.includes('efectivo')) {
                if (!tieneRider) vEfectivo += tot;
              } else if (met.includes('yape') || met.includes('plin')) {
                vYapePlin += tot;
                vPropinasDig += prop;
              } else {
                vTarjeta += tot;
                vPropinasDig += prop;
              }
            });

            const listaRidersTurno = Object.values(mapaRidersTurno);
            const efectivoRidersEntregado = listaRidersTurno.reduce(
              (acc, r) => acc + Number(ridersRendidosTurno[r.key] || 0),
              0
            );
            vEfectivo += efectivoRidersEntregado;

                        const adelantosEf = (movsPersonal || [])
              .filter((m) => {
                if (String(m.sucursal_id ?? '1') !== String(sucursalCierre)) return false;
                if (m.fecha !== fechaCierre) return false;
                if (!(m.tipo || '').toLowerCase().includes('adelanto')) return false;
                const notaLow = String(m.nota || m.motivo || '').toLowerCase();
                if (notaLow.includes('faltante cierre caja') || notaLow.includes('faltante entrega efectivo rider')) return false;
                if (corteTurnoTs > 0 && m.creado_en && new Date(m.creado_en).getTime() <= corteTurnoTs) return false;
                return true;
              })
              .reduce((acc, m) => acc + Number(m.monto || 0), 0);

            const retiroJefePendienteInput = Number(retiroJefeMonto) > 0 ? Number(retiroJefeMonto) : 0;
            const totalRetirosJefe = (retirosJefeTurno || []).reduce((acc, r) => acc + Number(r.monto || 0), 0) + retiroJefePendienteInput;
            const esperado = Number(montoInicial || 0) + vEfectivo - adelantosEf - totalRetirosJefe;
            const diferencia = efectivoContado !== '' ? Number((Number(efectivoContado) - esperado).toFixed(2)) : 0;
            const verificarArqueoParcial = () => {
              if (efectivoContado === '') return mostrarAviso('Arqueo Parcial', 'Ingresa primero el efectivo contado en caja para verificar el cuadre.');
              const estadoCuadre = diferencia === 0
                ? '✅ CAJA CUADRADA AL 100%'
                : diferencia > 0
                  ? `⚠️ SOBRANTE EN CAJA: +S/ ${diferencia.toFixed(2)}`
                  : `🚨 FALTANTE EN CAJA: -S/ ${Math.abs(diferencia).toFixed(2)}`;
              mostrarAviso(
                `🔍 Arqueo Parcial (${sucursalTablet?.cajero_nombre || 'Admin'})`,
                `Pedidos en turno: ${pedidosDiaSuc.length}\nEfectivo esperado: S/ ${esperado.toFixed(2)}\nEfectivo contado: S/ ${Number(efectivoContado).toFixed(2)}\n\n${estadoCuadre}\n\n(El turno sigue abierto)`
              );
            };
            const canceladosTurno = (pedidos || []).filter((p) => {
              if (p.estado !== 'Cancelado') return false;
              if (String(p.sucursal_id ?? '1') !== String(sucursalCierre)) return false;
              const tsPed = new Date(p.creado_en).getTime();
              if (corteTurnoTs > 0) return tsPed > corteTurnoTs;
              const fPeru = new Date(tsPed - 3 * 3600 * 1000).toISOString().split('T')[0];
              return fPeru === fechaCierre;
            }).length;

            const guardarCierre = async () => {
              if (!sucursalCierre) return mostrarAviso('Aviso', 'Selecciona una sucursal.');
              if (efectivoContado === '') return mostrarAviso('Aviso', 'Ingresa el efectivo real contado.');
              if (diferencia !== 0 && !String(observacionesCierre || '').trim()) {
                return mostrarAviso(
                  'Justificación obligatoria',
                  diferencia < 0
                    ? `Faltan S/ ${Math.abs(diferencia).toFixed(2)}. Explica el motivo en Observaciones (se descontará automáticamente de tu planilla).`
                    : `Sobran S/ ${diferencia.toFixed(2)}. Explica en Observaciones de dónde proviene ese dinero antes de cerrar.`
                );
              }
              setGuardandoCierre(true);
              try {
                const ahoraIso = new Date().toISOString();
                const nombreCaj = sucursalTablet?.cajero_nombre || 'Administrador';
                                                const listaRetirosFinal = [
                  ...(retirosJefeTurno || []),
                  ...(Number(retiroJefeMonto) > 0 ? [{ monto: Number(retiroJefeMonto), motivo: retiroJefeMotivo.trim() || 'Retiro / Consumo Jefe' }] : [])
                ];
                const resumenRetirosJefe = listaRetirosFinal.length > 0
                  ? `[👑 Retiros/Consumo Jefe: -S/ ${totalRetirosJefe.toFixed(2)} (${listaRetirosFinal.map(x => `${x.motivo}: S/ ${Number(x.monto).toFixed(2)}`).join(', ')})]`
                  : '';
                const obsFinal = [
                  String(observacionesCierre || '').trim(),
                  resumenRetirosJefe,
                  canceladosTurno > 0 ? `[⚠️ ${canceladosTurno} pedido(s) cancelado(s) en este turno]` : ''
                ].filter(Boolean).join(' • ');

                const r = await fetch(`${SUPABASE_URL}/rest/v1/cierres_caja`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
                  body: JSON.stringify({
                    sucursal_id: Number(sucursalCierre),
                    fecha: fechaCierre,
                    monto_inicial: Number(montoInicial || 0),
                    ventas_efectivo: vEfectivo,
                    ventas_yape_plin: vYapePlin,
                    ventas_tarjeta: vTarjeta,
                    adelantos_efectivo: Number((adelantosEf + totalRetirosJefe).toFixed(2)),
                    efectivo_esperado: esperado,
                    efectivo_real_contado: Number(efectivoContado),
                    diferencia,
                    estado: diferencia > 0 ? 'sobrante_revision' : 'cerrado',
                    cajero_nombre: nombreCaj,
                    cerrado_en: ahoraIso,
                    observaciones: obsFinal
                  })
                });
                if (r.ok) {
                  if (diferencia < 0 && sucursalTablet?.cajero_nombre) {
                    const nomBusq = sucursalTablet.cajero_nombre.trim().toLowerCase();
                    const empMatch = (personalLista || []).find(emp => {
                      const nEmp = String(emp.nombre_completo || emp.nombre || '').trim().toLowerCase();
                      return nEmp === nomBusq || nEmp.includes(nomBusq) || nomBusq.includes(nEmp);
                    });
                    if (empMatch) {
                      await fetch(`${SUPABASE_URL}/rest/v1/movimientos_personal`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
                        body: JSON.stringify({
                          trabajador_id: empMatch.id,
                          sucursal_id: Number(sucursalCierre),
                          fecha: fechaCierre,
                          tipo: 'ADELANTO',
                          monto: Math.abs(diferencia),
                          nota: `Faltante cierre caja (${nombreCaj}): ${String(observacionesCierre || '').trim()}`,
                          liquidado: false
                        })
                      });
                    }
                  }
                  setEfectivoContado('');
                  setObservacionesCierre('');
                  setRidersRendidosTurno({});
                  setEntregaRiderInput({});
                  setRetirosJefeTurno([]);
                  setRetiroJefeMonto('');
                  setRetiroJefeMotivo('');
                  await cargarCajerosYCierres();
                  if (typeof cargarTablas === 'function') await cargarTablas();
                  mostrarAviso(
                    'Turno Cerrado',
                    diferencia < 0
                      ? `Cierre registrado. El faltante de S/ ${Math.abs(diferencia).toFixed(2)} fue descontado automáticamente de la ficha de ${nombreCaj}.`
                      : diferencia > 0
                        ? `Cierre registrado con sobrante de +S/ ${diferencia.toFixed(2)} marcado en revisión para auditoría del administrador.`
                        : 'Cierre cuadrado al 100%. El contador del turno se reinició a 0.'
                  );
                } else {
                  mostrarAviso('Error', 'No se pudo guardar el cierre.');
                }
              } catch (e) {
                mostrarAviso('Error', e.message);
              }
              setGuardandoCierre(false);
            };

          return (
            <View style={[styles.tarjetaPedido, { borderColor: DORADO, marginBottom: 14 }]}>
              <Text style={{ color: DORADO, fontWeight: '900', fontSize: 14, marginBottom: 10 }}>ARQUEO DIARIO POR SUCURSAL</Text>

              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                                    {(!sucursalTablet ? (sucursalesAdmin || []) : []).map((s) => {
                  const act = String(sucursalCierre) === String(s.id);
                  return (
                    <TouchableOpacity
                      key={s.id}
                      onPress={() => setSucursalCierre(String(s.id))}
                      style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: act ? ROJO : '#1F2937', borderWidth: 1, borderColor: act ? DORADO : BORDE }}
                    >
                      <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 12 }}>{s.nombre}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
                <View style={{ backgroundColor: '#181C24', borderWidth: 1, borderColor: '#A855F7', borderRadius: 12, padding: 11, marginBottom: 12 }}>
                  <Text style={{ color: '#D8B4FE', fontSize: 12, fontWeight: '900', marginBottom: 3 }}>
                    👑 RETIRO DE EFECTIVO O PLATO DEL JEFE
                  </Text>
                  <Text style={{ color: '#9CA3AF', fontSize: 11, marginBottom: 8 }}>
                    Registra si el jefe tomó dinero o un plato sin pagar. Se descuenta de la caja esperada para no afectar al cajero(a).
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 6, marginBottom: 6 }}>
                    <TextInput
                      style={[styles.campo, { flex: 1, marginBottom: 0, paddingVertical: 8 }]}
                      placeholder="Monto S/ (ej. 10)"
                      placeholderTextColor="#6B7280"
                      keyboardType="decimal-pad"
                      value={retiroJefeMonto}
                      onChangeText={setRetiroJefeMonto}
                    />
                    <TextInput
                      style={[styles.campo, { flex: 2, marginBottom: 0, paddingVertical: 8 }]}
                      placeholder="Motivo (ej. Retiro jefe / Plato)"
                      placeholderTextColor="#6B7280"
                      value={retiroJefeMotivo}
                      onChangeText={setRetiroJefeMotivo}
                    />
                    <TouchableOpacity
                      onPress={() => {
                        const m = Number(retiroJefeMonto);
                        if (!m || m <= 0) return mostrarAviso('Aviso', 'Ingresa un monto válido.');
                        const mot = retiroJefeMotivo.trim() || 'Retiro / Consumo Jefe';
                        setRetirosJefeTurno([...retirosJefeTurno, { id: Date.now(), monto: m, motivo: mot }]);
                        setRetiroJefeMonto('');
                        setRetiroJefeMotivo('');
                      }}
                      style={{ backgroundColor: '#7E22CE', paddingHorizontal: 11, borderRadius: 9, justifyContent: 'center' }}
                    >
                      <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 11 }}>+</Text>
                    </TouchableOpacity>
                  </View>
                  {(retirosJefeTurno || []).map((rj) => (
                    <View key={rj.id} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#12151C', paddingHorizontal: 9, paddingVertical: 6, borderRadius: 8, marginTop: 4 }}>
                      <Text style={{ color: '#E9D5FF', fontSize: 11, fontWeight: '800' }}>• {rj.motivo}: -S/ {Number(rj.monto).toFixed(2)}</Text>
                      <TouchableOpacity onPress={() => setRetirosJefeTurno(retirosJefeTurno.filter(x => x.id !== rj.id))}>
                        <Text style={{ color: '#FCA5A5', fontWeight: '900', fontSize: 11 }}>✕</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>

                                {listaRidersTurno.length > 0 && (() => {
                  const pendientesR = listaRidersTurno.filter(r => ridersRendidosTurno[r.key] === undefined);
                  const totalPorRendir = pendientesR.reduce((acc, r) => acc + r.debe, 0);
                  const listaOrdenada = [
                    ...pendientesR,
                    ...listaRidersTurno.filter(r => ridersRendidosTurno[r.key] !== undefined)
                  ].filter(r => !busqRiderCaja.trim() || r.nombre.toLowerCase().includes(busqRiderCaja.trim().toLowerCase()));

                  return (
                    <View style={{ backgroundColor: '#181C24', borderWidth: 1.5, borderColor: pendientesR.length > 0 ? '#3B82F6' : '#16A34A', borderRadius: 14, padding: 12, marginBottom: 12 }}>
                      <TouchableOpacity
                        onPress={() => setVerRendicionRiders(!verRendicionRiders)}
                        style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
                      >
                        <View style={{ flex: 1, paddingRight: 8 }}>
                          <Text style={{ color: pendientesR.length > 0 ? '#60A5FA' : '#4ADE80', fontSize: 12, fontWeight: '900' }}>
                            🛵 RENDICIÓN MOTORIZADOS ({pendientesR.length} pend. / {listaRidersTurno.length})
                          </Text>
                          <Text style={{ color: DORADO, fontSize: 11, fontWeight: '800', marginTop: 2 }}>
                            Por cobrar en caja: S/ {totalPorRendir.toFixed(2)} • Toca para {verRendicionRiders ? 'ocultar' : 'desplegar'}
                          </Text>
                        </View>
                        <Text style={{ color: DORADO, fontSize: 15, fontWeight: '900' }}>{verRendicionRiders ? '▲' : '▼'}</Text>
                      </TouchableOpacity>

                      {verRendicionRiders && (
                        <View style={{ marginTop: 10 }}>
                          {listaRidersTurno.length >= 2 && (
                            <TextInput
                              style={[styles.campo, { marginBottom: 8, paddingVertical: 8 }]}
                              placeholder="🔍 Buscar motorizado por nombre..."
                              placeholderTextColor="#6B7280"
                              value={busqRiderCaja}
                              onChangeText={setBusqRiderCaja}
                            />
                          )}

                          {listaOrdenada.map((rItem) => {
                            const yaRendido = ridersRendidosTurno[rItem.key] !== undefined;
                            const valIngresado = entregaRiderInput[rItem.key] ?? '';
                            return (
                              <View key={rItem.key} style={{ backgroundColor: '#12151C', borderRadius: 10, padding: 9, marginBottom: 6, borderWidth: 1, borderColor: yaRendido ? '#16A34A' : '#2D3545' }}>
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: yaRendido ? 0 : 6 }}>
                                  <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 12 }}>
                                    {yaRendido ? '✅' : '🛵'} {rItem.nombre} ({rItem.pedidos})
                                  </Text>
                                  <Text style={{ color: DORADO, fontWeight: '900', fontSize: 12 }}>Debe: S/ {rItem.debe.toFixed(2)}</Text>
                                </View>
                                {yaRendido ? (
                                  <Text style={{ color: '#4ADE80', fontSize: 11, fontWeight: '800', marginTop: 3 }}>
                                    Entregó: S/ {Number(ridersRendidosTurno[rItem.key]).toFixed(2)}
                                    {Number(ridersRendidosTurno[rItem.key]) < rItem.debe
                                      ? ` • Faltante S/ ${(rItem.debe - Number(ridersRendidosTurno[rItem.key])).toFixed(2)} descontado al rider`
                                      : ' • Completo'}
                                  </Text>
                                ) : (
                                  <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                                    <TextInput
                                      style={[styles.campo, { flex: 1, marginBottom: 0, paddingVertical: 8 }]}
                                      placeholder={`Ej. ${rItem.debe.toFixed(2)}`}
                                      placeholderTextColor="#6B7280"
                                      keyboardType="decimal-pad"
                                      value={valIngresado}
                                      onChangeText={(t) => setEntregaRiderInput({ ...entregaRiderInput, [rItem.key]: t })}
                                    />
                                    <TouchableOpacity
                                                                          onPress={async () => {
                                      if (valIngresado === '') return mostrarAviso('Aviso', 'Ingresa el monto entregado por el motorizado.');
                                      const entregado = Number(valIngresado);
                                      const faltanteRider = Number((rItem.debe - entregado).toFixed(2));
                                      try {
                                        if (Array.isArray(rItem.idsPedidos) && rItem.idsPedidos.length > 0) {
                                          await fetch(`${SUPABASE_URL}/rest/v1/pedidos?id=in.(${rItem.idsPedidos.join(',')})`, {
                                            method: 'PATCH',
                                            headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
                                            body: JSON.stringify({ efectivo_rendido: true, estado_rider: 'Liquidado en caja' })
                                          });
                                        }
                                                                                if (faltanteRider > 0) {
                                          const nBusq = rItem.nombre.trim().toLowerCase();
                                          const empRider = (personalLista || []).find(emp => {
                                            const nEmp = String(emp.nombre_completo || emp.nombre || '').trim().toLowerCase();
                                            return nEmp === nBusq || nEmp.includes(nBusq) || nBusq.includes(nEmp);
                                          });
                                          if (empRider) {
                                            await fetch(`${SUPABASE_URL}/rest/v1/movimientos_personal`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
  body: JSON.stringify({
    trabajador_id: empRider.id,
    sucursal_id: Number(sucursalCierre),
    fecha: fechaCierre,
    tipo: 'ADELANTO',
    monto: faltanteRider,
    nota: `Faltante entrega efectivo rider (${rItem.nombre} • Cajero: ${sucursalTablet?.cajero_nombre || 'Admin'})`,
    liquidado: false
  })
});

                                          }
                                        }
                                        setRidersRendidosTurno({ ...ridersRendidosTurno, [rItem.key]: entregado });
                                        if (typeof cargarTablas === 'function') await cargarTablas();
                                        mostrarAviso(
                                          'Entrega Registrada',
                                          faltanteRider > 0
                                            ? `Se sumaron S/ ${entregado.toFixed(2)} a caja y se descontó el faltante de S/ ${faltanteRider.toFixed(2)} al motorizado ${rItem.nombre}.`
                                            : `Se sumaron S/ ${entregado.toFixed(2)} completos de ${rItem.nombre} a caja.`
                                        );
                                      } catch (e) {
                                        mostrarAviso('Error', 'No se pudo registrar la rendición del motorizado.');
                                      }
                                    }}

                                      style={{ backgroundColor: '#16A34A', paddingHorizontal: 11, paddingVertical: 9, borderRadius: 9 }}
                                    >
                                      <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 11 }}>✅ OK</Text>
                                    </TouchableOpacity>
                                  </View>
                                )}
                              </View>
                            );
                          })}
                        </View>
                      )}
                    </View>
                  );
                })()}
                
              <TextInput
                style={styles.campo}
                value={fechaCierre}
                onChangeText={setFechaCierre}
                placeholder="YYYY-MM-DD"
                placeholderTextColor="#6B7280"
              />

              <View style={{ backgroundColor: '#111827', padding: 12, borderRadius: 10, marginBottom: 10 }}>
                <Text style={{ color: '#FFF', fontSize: 13, marginBottom: 4 }}>💵 Ventas Efectivo: <Text style={{ color: '#4ADE80', fontWeight: '900' }}>S/ {vEfectivo.toFixed(2)}</Text></Text>
                <Text style={{ color: '#FFF', fontSize: 13, marginBottom: 4 }}>📱 Yape / Plin: <Text style={{ fontWeight: '900' }}>S/ {vYapePlin.toFixed(2)}</Text></Text>
                <Text style={{ color: '#FFF', fontSize: 13, marginBottom: 4 }}>💳 Tarjeta / Otros: <Text style={{ fontWeight: '900' }}>S/ {vTarjeta.toFixed(2)}</Text></Text>
                <Text style={{ color: DORADO, fontSize: 12, marginTop: 4 }}>🪙 Propinas digitales riders (aparte): S/ {vPropinasDig.toFixed(2)}</Text>
              </View>

              <Text style={{ color: '#9CA3AF', fontSize: 11, marginBottom: 4 }}>FONDO INICIAL DE CAJA (S/)</Text>
              <TextInput
                style={styles.campo}
                keyboardType="numeric"
                editable={!cierreGuardadoHoy && !sucursalTablet}
                value={montoInicial}
                onChangeText={setMontoInicial}
              />

              <Text style={{ color: '#FCA5A5', fontSize: 13, fontWeight: '900', marginBottom: 8 }}>
                (-) Adelantos personal en efectivo: - S/ {adelantosEf.toFixed(2)}
              </Text>

              <Text style={{ color: DORADO, fontSize: 15, fontWeight: '900', marginBottom: 10 }}>
                EFECTIVO ESPERADO EN CAJÓN: S/ {esperado.toFixed(2)}
              </Text>

              <Text style={{ color: '#9CA3AF', fontSize: 11, marginBottom: 4 }}>EFECTIVO REAL CONTADO (S/)</Text>
              <TextInput
                style={[styles.campo, { borderColor: DORADO }]}
                keyboardType="numeric"
                placeholder="0.00"
                placeholderTextColor="#6B7280"
                editable={!cierreGuardadoHoy}
                value={efectivoContado}
                onChangeText={setEfectivoContado}
              />

              {efectivoContado !== '' && (
                <View style={{ padding: 10, borderRadius: 10, backgroundColor: diferencia === 0 ? '#052E16' : '#450A0A', marginBottom: 10 }}>
                  <Text style={{ color: diferencia === 0 ? '#4ADE80' : '#FCA5A5', fontWeight: '900', textAlign: 'center', fontSize: 12 }}>
                    {diferencia === 0 ? '✅ CAJA CUADRADA PERFECTA (S/ 0.00)' : diferencia > 0 ? `⚠️ SOBRANTE: + S/ ${diferencia.toFixed(2)}` : `🚨 FALTANTE: - S/ ${Math.abs(diferencia).toFixed(2)}`}
                  </Text>
                </View>
              )}

              <TextInput
                style={styles.campo}
                placeholder="Observaciones del cierre (opcional)"
                placeholderTextColor="#6B7280"
                editable={!cierreGuardadoHoy}
                value={observacionesCierre}
                onChangeText={setObservacionesCierre}
              />
                <TouchableOpacity
                  onPress={verificarArqueoParcial}
                  style={{ backgroundColor: '#1E293B', borderWidth: 1.5, borderColor: DORADO, borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginBottom: 10 }}
                >
                  <Text style={{ color: DORADO, fontWeight: '900', fontSize: 13 }}>🔍 ARQUEO DE CAJA (VERIFICAR SIN CERRAR)</Text>
                </TouchableOpacity>

              {cierreGuardadoHoy ? (
                <View style={{ padding: 12, borderRadius: 10, backgroundColor: '#1F2937', alignItems: 'center' }}>
                  <Text style={{ color: '#9CA3AF', fontWeight: '900', fontSize: 12 }}>🔒 CAJA CERRADA PARA ESTA FECHA</Text>
                </View>
              ) : (
                <TouchableOpacity style={styles.boton} disabled={guardandoCierre} onPress={guardarCierre}>
                  <Text style={styles.textoBoton}>{guardandoCierre ? 'GUARDANDO...' : 'CONFIRMAR Y CERRAR CAJA'}</Text>
                </TouchableOpacity>
              )}
            </View>
          );
        })()}
{!sucursalTablet && (
  <View>
              {sucursalesAdmin.length > 0 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TouchableOpacity style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, backgroundColor: sucursalHistorial === 'todas' ? DORADO : '#1F2937' }} onPress={() => setSucursalHistorial('todas')}>
                      <Text style={{ color: sucursalHistorial === 'todas' ? '#000' : '#FFF', fontSize: 11, fontWeight: '900' }}>🏪 Todas las sedes</Text>
                    </TouchableOpacity>
                    {sucursalesAdmin.map(s => (
                      <TouchableOpacity key={s.id} style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, backgroundColor: String(sucursalHistorial) === String(s.id) ? DORADO : '#1F2937' }} onPress={() => setSucursalHistorial(String(s.id))}>
                        <Text style={{ color: String(sucursalHistorial) === String(s.id) ? '#000' : '#FFF', fontSize: 11, fontWeight: '900' }}>🏪 {s.nombre}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>
              )}

              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                {[
                  { id: 'hoy', titulo: 'Hoy (se renueva c/día)', monto: sumaV(vHoy), cant: vHoy.length },
                  { id: 'ayer', titulo: 'Ayer', monto: sumaV(vAyer), cant: vAyer.length },
                  { id: 'esta_semana', titulo: 'Esta semana', monto: sumaV(vEstaSem), cant: vEstaSem.length },
                  { id: 'semana_pasada', titulo: 'Semana pasada', monto: sumaV(vSemPas), cant: vSemPas.length },
                  { id: 'este_mes', titulo: 'Este mes', monto: sumaV(vEsteMes), cant: vEsteMes.length },
                  { id: 'mes_pasado', titulo: 'Mes pasado', monto: sumaV(vMesPas), cant: vMesPas.length },
                ].map(item => (
                  <TouchableOpacity key={item.id} onPress={() => setPeriodoVenta(item.id)} style={{ width: '48%', backgroundColor: TARJETA, borderRadius: 12, padding: 12, borderWidth: 1.5, borderColor: periodoVenta === item.id ? DORADO : BORDE }}>
                    <Text style={{ color: '#9CA3AF', fontSize: 11, fontWeight: '800' }}>{item.titulo}</Text>
                    <Text style={{ color: '#22C55E', fontSize: 18, fontWeight: '900', marginTop: 4 }}>S/ {item.monto.toFixed(2)}</Text>
                    <Text style={{ color: DORADO, fontSize: 10, fontWeight: '700', marginTop: 2 }}>{item.cant} pedidos</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={[styles.tarjetaPedido, { borderColor: DORADO }]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                  <View>
                    <Text style={{ color: '#9CA3AF', fontSize: 10, fontWeight: '800' }}>TICKET PROMEDIO</Text>
                    <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '900' }}>S/ {ticketProm.toFixed(2)}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', flex: 1, paddingLeft: 10 }}>
                    <Text style={{ color: '#9CA3AF', fontSize: 10, fontWeight: '800' }}>PLATO ESTRELLA</Text>
                    <Text numberOfLines={1} style={{ color: DORADO, fontSize: 13, fontWeight: '900' }}>{topPlato ? `${topPlato[0]} (${topPlato[1]})` : '—'}</Text>
                  </View>
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 8, borderTopWidth: 1, borderTopColor: BORDE }}>
                  <Text style={{ color: '#A855F7', fontSize: 11, fontWeight: '900' }}>💜 Yape/Plin: S/ {totYapePlin.toFixed(2)}</Text>
                  <Text style={{ color: '#22C55E', fontSize: 11, fontWeight: '900' }}>💵 Efectivo: S/ {totEfectivo.toFixed(2)}</Text>
                  {totOtros > 0 && <Text style={{ color: '#9CA3AF', fontSize: 11, fontWeight: '800' }}>Otros: S/ {totOtros.toFixed(2)}</Text>}
                </View>
                <TouchableOpacity
                  style={{ marginTop: 10, backgroundColor: '#16A34A', borderRadius: 10, paddingVertical: 8, alignItems: 'center' }}
                  onPress={() => {
                    const nomSede = sucursalHistorial === 'todas' ? 'Todas las sedes' : (sucursalesAdmin.find(s => String(s.id) === String(sucursalHistorial))?.nombre || 'Sede');
                    const txt = `📊 *CIERRE CLUB SAZÓN (${infoV.titulo.toUpperCase()})*\n🏪 ${nomSede}\n💰 Total: S/ ${infoV.total.toFixed(2)} (${infoV.lista.length} pedidos)\n🎟️ Ticket prom.: S/ ${ticketProm.toFixed(2)}\n💜 Yape/Plin: S/ ${totYapePlin.toFixed(2)}\n💵 Efectivo: S/ ${totEfectivo.toFixed(2)}`;
                    Linking.openURL('https://' + 'wa.me/?text=' + encodeURIComponent(txt));
                  }}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '900' }}>📤 COMPARTIR REPORTE POR WHATSAPP</Text>
                </TouchableOpacity>
              </View>
                                <TextInput
                style={[styles.campo, { marginBottom: 8 }]}
                placeholder="🔍 Buscar por PED-... o nombre de cliente"
                placeholderTextColor="#6B7280"
                value={busquedaHistorial}
                onChangeText={setBusquedaHistorial}
              />
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
                {[{ id: 'todos', lbl: 'Todos' }, { id: 'digital', lbl: '💜 Yape / Plin' }, { id: 'efectivo', lbl: '💵 Efectivo' }].map(m => (
                  <TouchableOpacity key={m.id} onPress={() => setMetodoHistorial(m.id)} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 9, backgroundColor: metodoHistorial === m.id ? DORADO : '#1F2937' }}>
                    <Text style={{ color: metodoHistorial === m.id ? '#000' : '#FFF', fontSize: 11, fontWeight: '900' }}>{m.lbl}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.titulo}>VENTAS: {infoV.titulo.toUpperCase()} (S/ {infoV.total.toFixed(2)})</Text>
              {listaFiltrada.length === 0 ? (
                <View style={styles.tarjetaVacia}><Text style={styles.textoVacio}>Sin ventas completadas en este filtro.</Text></View>
              ) : (
                listaFiltrada.map(p => (
                  <View key={p.id} style={styles.tarjetaPedido}>
                    <View style={styles.filaEntre}>
                      <Text style={[styles.numeroPedido, { color: DORADO, fontWeight: '900' }]}>{p.numero_pedido}</Text>
                      <Text style={{ color: '#22C55E', fontSize: 15, fontWeight: '900' }}>S/ {Number(p.total).toFixed(2)}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
                      <Text style={styles.descripcionPedido}>{p.perfiles?.nombre_completo || 'Cliente'} · {p.metodo_pago || 'Pedido'}</Text>
                      <Text style={{ color: '#9CA3AF', fontSize: 11 }}>{p.creado_en ? new Date(p.creado_en).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' }) : ''}</Text>
                    </View>
                  </View>
                ))
              )}
            
          </View>
        )}
</View>
      );
      })()}

            {sec === 'personal' && (() => {
        const hdrs = { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, Prefer: 'return=representation' };
        const filtrados = personalLista.filter(emp => sucursalPersonal === 'todas' || String(emp.sucursal_id || 1) === String(sucursalPersonal));

        const guardarTrabajador = async () => {
          if (!modalFormTrabajador) return;
          const { id, nombre_completo, telefono, password_hash, rol, sucursal_id, sueldo_base, frecuencia_pago, dia_descanso } = modalFormTrabajador;
          const telLimpio = String(telefono || '').replace(/\D/g, '');
          if (!String(nombre_completo || '').trim() || telLimpio.length < 6) {
            return mostrarAviso('Datos incompletos', 'Ingresa el nombre completo y un teléfono válido.');
          }
          const payload = {
            nombre_completo: String(nombre_completo).trim(),
            telefono: telLimpio,
            rol: rol || 'cocina',
            sucursal_id: Number(sucursal_id || 1),
            sueldo_base: Number(sueldo_base || 0),
            frecuencia_pago: frecuencia_pago || 'Semanal',
            dia_descanso: dia_descanso || 'Lunes'
          };
          if (String(password_hash || '').trim()) payload.password_hash = String(password_hash).trim();
          if (!id && !payload.password_hash) payload.password_hash = '123456';

          const url = id ? `${SUPABASE_URL}/rest/v1/perfiles?id=eq.${id}` : `${SUPABASE_URL}/rest/v1/perfiles`;
          const res = await fetch(url, { method: id ? 'PATCH' : 'POST', headers: hdrs, body: JSON.stringify(payload) });
          if (!res.ok) return mostrarAviso('Error', 'No se pudo guardar el trabajador (verifica que el teléfono no esté repetido).');
          setModalFormTrabajador(null);
          await cargarTablas();
          mostrarAviso('Guardado', id ? 'Datos y sucursal del trabajador actualizados.' : 'Nuevo trabajador registrado.');
        };

        const eliminarTrabajador = (emp) => {
          setModalConfirm({
            titulo: 'Eliminar trabajador',
            mensaje: `¿Seguro que deseas eliminar a ${emp.nombre_completo} y todo su historial laboral?`,
            onConfirm: async () => {
              await fetch(`${SUPABASE_URL}/rest/v1/perfiles?id=eq.${emp.id}`, { method: 'DELETE', headers: hdrs });
              await cargarTablas();
              mostrarAviso('Eliminado', 'Trabajador eliminado correctamente.');
            }
          });
        };

                const registrarMovimiento = async () => {
          if (!modalMovPersonal) return;
          const { trabajador, tipo, monto, nota, fecha } = modalMovPersonal;
          const mNum = Number(monto || 0);
          if (['ADELANTO', 'BONO', 'FERIADO', 'DESCUENTO'].includes(tipo) && mNum <= 0) {
            return mostrarAviso('Monto inválido', 'Ingresa un monto mayor a 0.');
          }
          const res = await fetch(`${SUPABASE_URL}/rest/v1/movimientos_personal`, {
            method: 'POST',
            headers: hdrs,
            body: JSON.stringify({
              trabajador_id: trabajador.id,
              sucursal_id: Number(trabajador.sucursal_id || 1),
              tipo,
              monto: mNum,
              fecha: fecha || new Date().toISOString().slice(0, 10),
              nota: String(nota || '').trim(),
              liquidado: false
            })
          });
          if (!res.ok) {
            const errTxt = await res.text();
            return mostrarAviso('Error al guardar', errTxt || 'Supabase rechazó el registro.');
          }
          setModalMovPersonal(null);
          await cargarTablas();
          mostrarAviso('Registrado', 'Movimiento guardado en la ficha del trabajador.');
        };

        const eliminarMovimiento = (movId) => {
          setModalConfirm({
            titulo: 'Borrar movimiento',
            mensaje: '¿Eliminar este registro de la ficha del trabajador?',
            onConfirm: async () => {
              await fetch(`${SUPABASE_URL}/rest/v1/movimientos_personal?id=eq.${movId}`, { method: 'DELETE', headers: hdrs });
              await cargarTablas();
            }
          });
        };

                const liquidarPeriodo = (trabajador, netoPagar, resumenDetalle = '') => {
          setModalConfirm({
            titulo: 'Liquidar periodo',
            mensaje: `¿Confirmas el pago neto de ${MONEDA_SIMBOLO} ${netoPagar.toFixed(2)} a ${trabajador.nombre_completo}, liquidando sus adelantos y efectivo en caja pendiente?`,
            onConfirm: async () => {
              const fechaHoy = new Date().toISOString().slice(0, 10);
              await fetch(`${SUPABASE_URL}/rest/v1/movimientos_personal?trabajador_id=eq.${trabajador.id}&liquidado=eq.false`, {
                method: 'PATCH',
                headers: hdrs,
                body: JSON.stringify({ liquidado: true })
              });
              await fetch(`${SUPABASE_URL}/rest/v1/pedidos?rider_id=eq.${trabajador.id}&estado=eq.Completado&metodo_pago=eq.Efectivo&estado_rider=neq.Liquidado%20en%20caja`, {
                method: 'PATCH',
                headers: hdrs,
                body: JSON.stringify({ estado_rider: 'Liquidado en caja' })
              });
              await fetch(`${SUPABASE_URL}/rest/v1/movimientos_personal`, {
                method: 'POST',
                headers: hdrs,
                body: JSON.stringify({
                  trabajador_id: trabajador.id,
                  sucursal_id: Number(trabajador.sucursal_id || 1),
                  tipo: 'PAGO_SUELDO',
                  monto: netoPagar,
                  fecha: fechaHoy,
                  nota: resumenDetalle || 'Liquidación de periodo',
                  liquidado: true
                })
              });
              await cargarTablas();
              if (recargar) await recargar();
              mostrarAviso('Periodo liquidado', `Pago y caja liquidados para ${trabajador.nombre_completo}.`);
            }
          });
        };

              return (
          <View>
            <TouchableOpacity
              onPress={() => setModalFormTrabajador({ id: null, nombre_completo: '', telefono: '', password_hash: '', rol: 'cocina', sucursal_id: sucursalPersonal !== 'todas' ? Number(sucursalPersonal) : 1, sueldo_base: '', frecuencia_pago: 'Semanal', dia_descanso: 'Lunes' })}
              style={{ backgroundColor: '#16A34A', paddingVertical: 11, borderRadius: 12, alignItems: 'center', marginBottom: 10 }}
            >
              <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '900' }}>+ AÑADIR NUEVO TRABAJADOR</Text>
            </TouchableOpacity>

            {sucursalesAdmin.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <TouchableOpacity onPress={() => setSucursalPersonal('todas')} style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, backgroundColor: sucursalPersonal === 'todas' ? ROJO : TARJETA, borderWidth: 1, borderColor: BORDE }}>
                    <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '900' }}>Todas las sedes ({personalLista.length})</Text>
                  </TouchableOpacity>
                  {sucursalesAdmin.map(s => (
                    <TouchableOpacity key={s.id} onPress={() => setSucursalPersonal(String(s.id))} style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, backgroundColor: String(sucursalPersonal) === String(s.id) ? ROJO : TARJETA, borderWidth: 1, borderColor: BORDE }}>
                      <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '900' }}>{s.nombre}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            )}

            {filtrados.length === 0 ? (
              <View style={styles.tarjetaVacia}><Text style={styles.textoVacio}>No hay trabajadores registrados en esta sede.</Text></View>
            ) : (
              filtrados.map(emp => {
                const movsActivos = movsPersonal.filter(m => m.trabajador_id === emp.id && !m.liquidado);
                const movsTodos = movsPersonal.filter(m => m.trabajador_id === emp.id).slice(0, 8);
                const sueldoBase = Number(emp.sueldo_base || 0);
                const totalAdelantos = movsActivos.filter(m => m.tipo === 'ADELANTO').reduce((a, b) => a + Number(b.monto || 0), 0);
                const totalBonosFeriados = movsActivos.filter(m => m.tipo === 'BONO' || m.tipo === 'FERIADO').reduce((a, b) => a + Number(b.monto || 0), 0);
                const totalDescuentos = movsActivos.filter(m => m.tipo === 'DESCUENTO' || m.tipo === 'FALTA').reduce((a, b) => a + Number(b.monto || 0), 0);
                const diasLibres = movsActivos.filter(m => m.tipo === 'DIA_LIBRE').length;
                const feriadosTrab = movsActivos.filter(m => m.tipo === 'FERIADO').length;
                const faltas = movsActivos.filter(m => m.tipo === 'FALTA').length;
                const efectivoCaja = (Array.isArray(pedidos) ? pedidos : [])
  .filter(p => String(p.rider_id) === String(emp.id) && p.estado === 'Completado' && p.metodo_pago === 'Efectivo' && p.estado_rider !== 'Liquidado en caja' && !p.efectivo_rendido)
  .reduce((a, b) => a + Number(b.total || 0), 0);
const netoPagar = Math.max(0, sueldoBase + totalBonosFeriados - totalAdelantos - totalDescuentos - efectivoCaja);
                const nombreSede = sucursalesAdmin.find(s => String(s.id) === String(emp.sucursal_id || 1))?.nombre || `Sede #${emp.sucursal_id || 1}`;

                return (
                  <View key={emp.id} style={[styles.tarjetaPedido, { borderColor: DORADO }]}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                      <View style={{ flex: 1, paddingRight: 6 }}>
                        <Text style={{ color: '#FFF', fontSize: 15, fontWeight: '900' }}>{emp.nombre_completo || 'Sin nombre'}</Text>
                        <Text style={{ color: '#9CA3AF', fontSize: 11 }}>{String(emp.rol || 'personal').toUpperCase()} • {nombreSede}</Text>
                        <Text style={{ color: '#9CA3AF', fontSize: 11 }}>Tel: {emp.telefono || '-'}</Text>
                        <Text style={{ color: DORADO, fontSize: 11, fontWeight: '800', marginTop: 2 }}>Pago {emp.frecuencia_pago || 'Semanal'} • Descanso fijo: {emp.dia_descanso || 'Lunes'}</Text>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 5 }}>
                        <TouchableOpacity onPress={() => setModalFormTrabajador({ id: emp.id, nombre_completo: emp.nombre_completo || '', telefono: emp.telefono || '', password_hash: '', rol: emp.rol || 'cocina', sucursal_id: Number(emp.sucursal_id || 1), sueldo_base: String(sueldoBase), frecuencia_pago: emp.frecuencia_pago || 'Semanal', dia_descanso: emp.dia_descanso || 'Lunes' })} style={{ backgroundColor: '#1F2937', paddingHorizontal: 9, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: DORADO }}>
                          <Text style={{ color: DORADO, fontSize: 10, fontWeight: '900' }}>EDITAR</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => eliminarTrabajador(emp)} style={{ backgroundColor: '#7F1D1D', paddingHorizontal: 8, paddingVertical: 6, borderRadius: 8 }}>
                          <Text style={{ color: '#FFF', fontSize: 10, fontWeight: '900' }}>✕</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                      <View style={{ flex: 1, minWidth: '45%', backgroundColor: '#0B0B10', padding: 8, borderRadius: 10, borderWidth: 1, borderColor: BORDE }}>
                        <Text style={{ color: '#9CA3AF', fontSize: 9, fontWeight: '800' }}>SUELDO BASE ({String(emp.frecuencia_pago || 'Semanal').toUpperCase()})</Text>
                        <Text style={{ color: '#FFF', fontSize: 14, fontWeight: '900' }}>{MONEDA_SIMBOLO} {sueldoBase.toFixed(2)}</Text>
                      </View>
                      <View style={{ flex: 1, minWidth: '45%', backgroundColor: '#052E16', padding: 8, borderRadius: 10, borderWidth: 1, borderColor: '#16A34A' }}>
                        <Text style={{ color: '#86EFAC', fontSize: 9, fontWeight: '800' }}>NETO A PAGAR AHORA</Text>
                        <Text style={{ color: '#22C55E', fontSize: 15, fontWeight: '900' }}>{MONEDA_SIMBOLO} {netoPagar.toFixed(2)}</Text>
                      </View>
                      <View style={{ flex: 1, minWidth: '30%', backgroundColor: '#0B0B10', padding: 7, borderRadius: 8 }}>
              
                        <Text style={{ color: '#FCA5A5', fontSize: 9, fontWeight: '800' }}>ADELANTOS</Text>
                        <Text style={{ color: '#EF4444', fontSize: 12, fontWeight: '900' }}>- {MONEDA_SIMBOLO} {totalAdelantos.toFixed(2)}</Text>
                      </View>
                   {efectivoCaja > 0 && (
                    <View style={{ flex: 1, minWidth: '30%', backgroundColor: '#450A0A', padding: 7, borderRadius: 8, borderWidth: 1, borderColor: '#EF4444' }}>
                    <Text style={{ color: '#FCA5A5', fontSize: 9, fontWeight: '800' }}>EN CAJA (SIN ENTREGAR)</Text>
                    <Text style={{ color: '#EF4444', fontSize: 12, fontWeight: '900' }}>- {MONEDA_SIMBOLO} {efectivoCaja.toFixed(2)}</Text>
                     </View>
                      )}

                      <View style={{ flex: 1, minWidth: '30%', backgroundColor: '#0B0B10', padding: 7, borderRadius: 8 }}>
                        <Text style={{ color: '#FDE047', fontSize: 9, fontWeight: '800' }}>FERIADOS / BONOS</Text>
                        <Text style={{ color: DORADO, fontSize: 12, fontWeight: '900' }}>+ {MONEDA_SIMBOLO} {totalBonosFeriados.toFixed(2)}</Text>
                      </View>
                      <View style={{ flex: 1, minWidth: '30%', backgroundColor: '#0B0B10', padding: 7, borderRadius: 8 }}>
                        <Text style={{ color: '#93C5FD', fontSize: 9, fontWeight: '800' }}>DÍAS PERIODO</Text>
                        <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '900' }}>Lib: {diasLibres} | Fer: {feriadosTrab} | Fal: {faltas}</Text>
                      </View>
                    </View>

                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                      <TouchableOpacity onPress={() => setModalMovPersonal({ trabajador: emp, tipo: 'ADELANTO', monto: '', nota: '', fecha: new Date().toISOString().slice(0, 10) })} style={{ flex: 1, minWidth: '30%', backgroundColor: '#7F1D1D', paddingVertical: 8, borderRadius: 8, alignItems: 'center' }}>
                        <Text style={{ color: '#FFF', fontSize: 10, fontWeight: '900' }}>+ ADELANTO</Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => setModalMovPersonal({ trabajador: emp, tipo: 'FERIADO', monto: '', nota: 'Feriado trabajado', fecha: new Date().toISOString().slice(0, 10) })} style={{ flex: 1, minWidth: '30%', backgroundColor: '#78350F', paddingVertical: 8, borderRadius: 8, alignItems: 'center' }}>
                        <Text style={{ color: DORADO, fontSize: 10, fontWeight: '900' }}>+ FERIADO / BONO</Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => setModalMovPersonal({ trabajador: emp, tipo: 'DIA_LIBRE', monto: '0', nota: 'Día libre tomado', fecha: new Date().toISOString().slice(0, 10) })} style={{ flex: 1, minWidth: '30%', backgroundColor: '#1E3A8A', paddingVertical: 8, borderRadius: 8, alignItems: 'center' }}>
                        <Text style={{ color: '#FFF', fontSize: 10, fontWeight: '900' }}>+ DÍA LIBRE / FALTA</Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => liquidarPeriodo(emp, netoPagar, `Base ${MONEDA_SIMBOLO}${sueldoBase.toFixed(2)} | Adelantos -${MONEDA_SIMBOLO}${totalAdelantos.toFixed(2)} | Caja -${MONEDA_SIMBOLO}${efectivoCaja.toFixed(2)} | Bonos +${MONEDA_SIMBOLO}${totalBonosFeriados.toFixed(2)}`)} style={{ width: '100%', backgroundColor: '#16A34A', paddingVertical: 9, borderRadius: 8, alignItems: 'center', marginTop: 2 }}>
                        <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '900' }}>LIQUIDAR Y PAGAR PERIODO ({MONEDA_SIMBOLO} {netoPagar.toFixed(2)})</Text>
                      </TouchableOpacity>
                    </View>

                                        {movsActivos.length > 0 && (
                      <View style={{ backgroundColor: '#0B0B10', padding: 8, borderRadius: 8, borderWidth: 1, borderColor: BORDE, marginBottom: 6 }}>
                        <Text style={{ color: '#9CA3AF', fontSize: 10, fontWeight: '900', marginBottom: 4 }}>MOVIMIENTOS DEL PERIODO ACTUAL:</Text>
                        {movsActivos.map(m => (
                          <View key={m.id} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4, borderBottomWidth: 0.5, borderBottomColor: '#1F2937' }}>
                            <Text style={{ color: '#E5E7EB', fontSize: 11, flex: 1 }}>
                              {m.fecha} • {m.tipo.replace('_', ' ')} {m.nota ? `(${m.nota})` : ''}
                            </Text>
                            {Number(m.monto || 0) > 0 && (
                              <Text style={{ color: ['ADELANTO', 'DESCUENTO', 'FALTA'].includes(m.tipo) ? '#EF4444' : '#22C55E', fontSize: 11, fontWeight: '900', marginRight: 8 }}>
                                {['ADELANTO', 'DESCUENTO', 'FALTA'].includes(m.tipo) ? '-' : '+'} {MONEDA_SIMBOLO} {Number(m.monto).toFixed(2)}
                              </Text>
                            )}
                            <TouchableOpacity onPress={() => eliminarMovimiento(m.id)} style={{ paddingHorizontal: 6, paddingVertical: 2, backgroundColor: '#1F2937', borderRadius: 5 }}>
                              <Text style={{ color: '#EF4444', fontSize: 10, fontWeight: '900' }}>✕</Text>
                            </TouchableOpacity>
                          </View>
                        ))}
                      </View>
                    )}
                    {(() => {
                      const pagosCerrados = movsPersonal.filter(m => m.trabajador_id === emp.id && m.tipo === 'PAGO_SUELDO');
                      if (pagosCerrados.length === 0) return null;
                      const abiertoEmp = Boolean(historialAbierto[emp.id]);
                      return (
                        <View style={{ backgroundColor: '#0B0B10', borderRadius: 8, borderWidth: 1, borderColor: BORDE, overflow: 'hidden' }}>
                          <TouchableOpacity
                            onPress={() => setHistorialAbierto(prev => ({ ...prev, [emp.id]: !prev[emp.id] }))}
                            style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 9, backgroundColor: '#111827' }}
                          >
                            <Text style={{ color: DORADO, fontSize: 11, fontWeight: '900' }}>📂 HISTORIAL DE PAGOS POR FECHA ({pagosCerrados.length})</Text>
                            <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '900' }}>{abiertoEmp ? '▲' : '▼'}</Text>
                          </TouchableOpacity>
                          {abiertoEmp && (
                            <View style={{ padding: 8 }}>
                              {pagosCerrados.map(pago => {
                                const keyFecha = `${emp.id}_${pago.id}`;
                                const verDetalle = Boolean(historialAbierto[keyFecha]);
                                return (
                                  <View key={pago.id} style={{ borderBottomWidth: 0.5, borderBottomColor: '#1F2937', paddingVertical: 5 }}>
                                    <TouchableOpacity
                                      onPress={() => setHistorialAbierto(prev => ({ ...prev, [keyFecha]: !prev[keyFecha] }))}
                                      style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
                                    >
                                      <Text style={{ color: '#E5E7EB', fontSize: 11, fontWeight: '800' }}>📅 {pago.fecha} {verDetalle ? '▾' : '▸'}</Text>
                                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                        <Text style={{ color: '#22C55E', fontSize: 12, fontWeight: '900' }}>{MONEDA_SIMBOLO} {Number(pago.monto || 0).toFixed(2)}</Text>
                                        <TouchableOpacity onPress={() => eliminarMovimiento(pago.id)} style={{ paddingHorizontal: 5, paddingVertical: 1, backgroundColor: '#1F2937', borderRadius: 4 }}>
                                          <Text style={{ color: '#EF4444', fontSize: 9, fontWeight: '900' }}>✕</Text>
                                        </TouchableOpacity>
                                      </View>
                                    </TouchableOpacity>
                                    {verDetalle && (
                                      <Text style={{ color: '#9CA3AF', fontSize: 10, marginTop: 4, paddingLeft: 6 }}>
                                        Detalle: {pago.nota || 'Liquidación de periodo'}
                                      </Text>
                                    )}
                                  </View>
                                );
                              })}
                            </View>
                          )}
                        </View>
                      );
                    })()}

                  </View>
                );
              })
            )}

            <Modal visible={Boolean(modalMovPersonal)} transparent animationType="fade" onRequestClose={() => setModalMovPersonal(null)}>
              <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.82)', justifyContent: 'center', padding: 18 }}>
                {modalMovPersonal && (
                  <View style={{ backgroundColor: TARJETA, borderWidth: 1.5, borderColor: DORADO, borderRadius: 16, padding: 16 }}>
                    <Text style={{ color: DORADO, fontSize: 15, fontWeight: '900', marginBottom: 10 }}>Registrar en {modalMovPersonal.trabajador.nombre_completo}</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                      {['ADELANTO', 'FERIADO', 'BONO', 'DIA_LIBRE', 'FALTA', 'DESCUENTO'].map(tp => (
                        <TouchableOpacity key={tp} onPress={() => setModalMovPersonal(prev => ({ ...prev, tipo: tp }))} style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: modalMovPersonal.tipo === tp ? ROJO : '#0B0B10', borderWidth: 1, borderColor: BORDE }}>
                          <Text style={{ color: '#FFF', fontSize: 10, fontWeight: '900' }}>{tp.replace('_', ' ')}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                    {modalMovPersonal.tipo !== 'DIA_LIBRE' && (
                      <TextInput style={[styles.campo, { marginBottom: 8 }]} placeholder={`Monto en ${MONEDA_SIMBOLO} (ej. 50)`} placeholderTextColor="#6B7280" keyboardType="numeric" value={modalMovPersonal.monto} onChangeText={v => setModalMovPersonal(prev => ({ ...prev, monto: v }))} />
                    )}
                    <TextInput style={[styles.campo, { marginBottom: 8 }]} placeholder="Fecha (AAAA-MM-DD)" placeholderTextColor="#6B7280" value={modalMovPersonal.fecha} onChangeText={v => setModalMovPersonal(prev => ({ ...prev, fecha: v }))} />
                    <TextInput style={[styles.campo, { marginBottom: 12 }]} placeholder="Nota / Motivo (ej. Adelanto pasajes, Feriado)" placeholderTextColor="#6B7280" value={modalMovPersonal.nota} onChangeText={v => setModalMovPersonal(prev => ({ ...prev, nota: v }))} />
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <TouchableOpacity onPress={() => setModalMovPersonal(null)} style={{ flex: 1, backgroundColor: '#1F2937', paddingVertical: 11, borderRadius: 10, alignItems: 'center' }}><Text style={{ color: '#FFF', fontWeight: '900', fontSize: 11 }}>CANCELAR</Text></TouchableOpacity>
                      <TouchableOpacity onPress={registrarMovimiento} style={{ flex: 1, backgroundColor: '#16A34A', paddingVertical: 11, borderRadius: 10, alignItems: 'center' }}><Text style={{ color: '#FFF', fontWeight: '900', fontSize: 11 }}>GUARDAR</Text></TouchableOpacity>
                    </View>
                  </View>
                )}
              </View>
            </Modal>

            <Modal visible={Boolean(modalFormTrabajador)} transparent animationType="fade" onRequestClose={() => setModalFormTrabajador(null)}>
              <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: 16 }}>
                {modalFormTrabajador && (
                  <ScrollView style={{ maxHeight: '88%', backgroundColor: TARJETA, borderWidth: 1.5, borderColor: DORADO, borderRadius: 16, padding: 16 }}>
                    <Text style={{ color: DORADO, fontSize: 15, fontWeight: '900', marginBottom: 10 }}>{modalFormTrabajador.id ? 'Editar Trabajador y Sucursal' : 'Nuevo Trabajador'}</Text>
                    <TextInput style={[styles.campo, { marginBottom: 8 }]} placeholder="Nombre completo" placeholderTextColor="#6B7280" value={modalFormTrabajador.nombre_completo} onChangeText={v => setModalFormTrabajador(prev => ({ ...prev, nombre_completo: v }))} />
                    <TextInput style={[styles.campo, { marginBottom: 8 }]} placeholder="Teléfono (ej. 987654321)" placeholderTextColor="#6B7280" keyboardType="phone-pad" value={modalFormTrabajador.telefono} onChangeText={v => setModalFormTrabajador(prev => ({ ...prev, telefono: v }))} />
                    <TextInput style={[styles.campo, { marginBottom: 8 }]} placeholder={modalFormTrabajador.id ? 'Nueva contraseña (dejar vacío para no cambiar)' : 'Contraseña de acceso'} placeholderTextColor="#6B7280" value={modalFormTrabajador.password_hash} onChangeText={v => setModalFormTrabajador(prev => ({ ...prev, password_hash: v }))} />
                    <Text style={{ color: '#9CA3AF', fontSize: 10, fontWeight: '900', marginBottom: 4 }}>CARGO / ROL:</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginBottom: 8 }}>
                      {['repartidor', 'cocina', 'caja', 'atencion', 'administrador'].map(rl => (
                        <TouchableOpacity key={rl} onPress={() => setModalFormTrabajador(prev => ({ ...prev, rol: rl }))} style={{ paddingHorizontal: 9, paddingVertical: 6, borderRadius: 8, backgroundColor: modalFormTrabajador.rol === rl ? ROJO : '#0B0B10', borderWidth: 1, borderColor: BORDE }}>
                          <Text style={{ color: '#FFF', fontSize: 10, fontWeight: '900' }}>{rl.toUpperCase()}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                    {sucursalesAdmin.length > 0 && (
                      <View style={{ marginBottom: 8 }}>
                        <Text style={{ color: '#9CA3AF', fontSize: 10, fontWeight: '900', marginBottom: 4 }}>SUCURSAL ASIGNADA:</Text>
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
                          {sucursalesAdmin.map(s => (
                            <TouchableOpacity key={s.id} onPress={() => setModalFormTrabajador(prev => ({ ...prev, sucursal_id: Number(s.id) }))} style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: Number(modalFormTrabajador.sucursal_id) === Number(s.id) ? '#16A34A' : '#0B0B10', borderWidth: 1, borderColor: BORDE }}>
                              <Text style={{ color: '#FFF', fontSize: 10, fontWeight: '900' }}>{s.nombre}</Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                      </View>
                    )}
                    <TextInput style={[styles.campo, { marginBottom: 8 }]} placeholder={`Sueldo base (${MONEDA_SIMBOLO})`} placeholderTextColor="#6B7280" keyboardType="numeric" value={modalFormTrabajador.sueldo_base} onChangeText={v => setModalFormTrabajador(prev => ({ ...prev, sueldo_base: v }))} />
                    <View style={{ flexDirection: 'row', gap: 5, marginBottom: 8 }}>
                      {['Diario', 'Semanal', 'Quincenal', 'Mensual'].map(fr => (
                        <TouchableOpacity key={fr} onPress={() => setModalFormTrabajador(prev => ({ ...prev, frecuencia_pago: fr }))} style={{ flex: 1, paddingVertical: 7, borderRadius: 8, alignItems: 'center', backgroundColor: modalFormTrabajador.frecuencia_pago === fr ? ROJO : '#0B0B10', borderWidth: 1, borderColor: BORDE }}>
                          <Text style={{ color: '#FFF', fontSize: 10, fontWeight: '900' }}>{fr}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                    <TextInput style={[styles.campo, { marginBottom: 12 }]} placeholder="Día de descanso fijo (ej. Lunes)" placeholderTextColor="#6B7280" value={modalFormTrabajador.dia_descanso} onChangeText={v => setModalFormTrabajador(prev => ({ ...prev, dia_descanso: v }))} />
                    <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
                      <TouchableOpacity onPress={() => setModalFormTrabajador(null)} style={{ flex: 1, backgroundColor: '#1F2937', paddingVertical: 11, borderRadius: 10, alignItems: 'center' }}><Text style={{ color: '#FFF', fontWeight: '900', fontSize: 11 }}>CANCELAR</Text></TouchableOpacity>
                      <TouchableOpacity onPress={guardarTrabajador} style={{ flex: 1, backgroundColor: '#16A34A', paddingVertical: 11, borderRadius: 10, alignItems: 'center' }}><Text style={{ color: '#FFF', fontWeight: '900', fontSize: 11 }}>GUARDAR</Text></TouchableOpacity>
                    </View>
                  </ScrollView>
                )}
              </View>
            </Modal>
          </View>
        );
      })()}

    </ScrollView>
  );
                                                                                                                                                                                             }
