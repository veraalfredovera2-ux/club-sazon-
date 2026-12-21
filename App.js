import React, { useState, useEffect, useRef } from 'react';
import { SafeAreaView, View, Text, ScrollView, TouchableOpacity, TextInput, Image, Modal, Platform, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { styles, ROJO, DORADO, TARJETA, BORDE } from './estilos';
import { NavegacionSuperior, BarraInferiorCliente, PantallaBienvenida, PantallaLogin, PantallaRegistro, PantallaRecuperar, SiluetaBlanca, LOGO, BANNER_COMIDA } from './pantallas';
import { VentanaAviso, mostrarAviso, pedirConfirmacion, reproducirTimbreAlerta } from './avisos';
import { VistaAdmin } from './admin';
import { VistaRider } from './rider';
import { iniciarOneSignalWeb, pedirPermisoPushWeb, mostrarNotificacionLocalNativa } from './push';
import {
  SUPABASE_URL, SUPABASE_KEY, apiSupabase,
  categorias, obtenerCatalogo, obtenerPromociones, obtenerRecompensas, obtenerConfigPagos,
  obtenerDatosCliente, obtenerPedidosAdmin, registrarUsuario, ingresarUsuario, actualizarFotoPerfilNube,
  crearNuevoPedido, actualizarEstadoPedidoAdmin, confirmarRecepcionYDarPuntos, cancelarPedidoYDescontar,
  canjearRecompensaCliente, subirImagenGaleria, verificarEstadoLocalPeru, obtenerHoraPeru, estaDentroRangoMinutos, cargarSucursales
} from './servicios';

function DegradadoOscuroCard() {
  return (
    <LinearGradient
      pointerEvents="none"
      colors={['transparent', 'rgba(7,7,9,0.22)', 'rgba(7,7,9,0.78)', 'rgba(7,7,9,0.96)']}
      locations={[0.42, 0.62, 0.84, 1]}
      style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}
    />
  );
}

function calcularDistanciaKm(lat1, lon1, lat2, lon2) {
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function seleccionarYComprimirAvatar() {
  if (Platform.OS !== 'web') {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) throw new Error('Permite el acceso a la galería para cambiar tu foto.');
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: new Array(1, 1),
      quality: 0.65,
      base64: true
    });
    if (res.canceled || !res.assets?.length) return null;
    const asset = res.assets.at(0);
    return asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
  }
  return new Promise((resolve) => {
    if (typeof document === 'undefined') return resolve(null);
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/*';
    inp.onchange = (e) => {
      const file = e.target.files?.item(0);
      if (!file) return resolve(null);
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new window.Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const max = 260;
          const scale = Math.min(max / img.width, max / img.height, 1);
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.8));
        };
        img.onerror = () => resolve(ev.target?.result || null);
        img.src = ev.target?.result;
      };
      reader.readAsDataURL(file);
    };
    inp.click();
  });
}
function IconoRojo({ tipo }) {
  const mapaIconos = {
    menu: 'restaurant-outline',
    promos: 'gift-outline',
    ofertas: 'pricetag-outline',
    novedades: 'megaphone-outline',
    puntos: 'star-outline',
    canjes: 'trophy-outline',
    carrito: 'cart-outline',
    pedidos: 'receipt-outline',
    cuenta: 'person-outline',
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

export default function App() {
  const [pantallaAuth, setPantallaAuth] = useState('bienvenida');
  const [usuario, setUsuario] = useState(null);
  const [rol, setRol] = useState(null);
    const [sucursalTablet, setSucursalTablet] = useState(null);
  const [modalTabletLogin, setModalTabletLogin] = useState(false);
  const [sucursalesListaTab, setSucursalesListaTab] = useState([]);
  const [sucSelTab, setSucSelTab] = useState(null);
  const [pinTabInput, setPinTabInput] = useState('');
  const [userTabInput, setUserTabInput] = useState('');
  const [errorTabPin, setErrorTabPin] = useState('');
  const [modoClienteRider, setModoClienteRider] = useState(true);
  const [fotoPerfil, setFotoPerfil] = useState(null);
  const [vista, setVista] = useState('inicio');
  const [filtroPedCli, setFiltroPedCli] = useState('Activos');
  const [catActiva, setCatActiva] = useState('Todas');
  const [viendoCategoriasMenu, setViendoCategoriasMenu] = useState(true);
  const [catalogo, setCatalogo] = useState([]);
  const [promos, setPromos] = useState([]);
  const [recompensas, setRecompensas] = useState([]);
  const [promoDetalle, setPromoDetalle] = useState(null);
  const [verHistorialPts, setVerHistorialPts] = useState(false);
  const [cfgPagos, setCfgPagos] = useState({
    qr_yape: '', qr_plin: '', titularLimpio: 'Club Sazón',
    local_lat: '-12.069706', local_lng: '-77.033827',
    tarifa_base: '4.00', tarifa_km: '1.50', local_cerrado: false,
    hora_apertura: '12:00', hora_cierre: '23:00',
    categorias_lista: categorias.filter(c => c !== 'Todas')
  });
  const [datosCli, setDatosCli] = useState({ puntos: 0, historial: [], pedidos: [], canjes: [] });
    const [chatPedidoCli, setChatPedidoCli] = useState(null);
  const [msgsChatCli, setMsgsChatCli] = useState([]);
  const [txtChatCli, setTxtChatCli] = useState('');
  const [enviandoChatCli, setEnviandoChatCli] = useState(false);
    const [leidoChatCliTs, setLeidoChatCliTs] = useState(0);
  const cargarMsgsCli = async (pedId) => {
    if (!pedId || !SUPABASE_URL) return;
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/mensajes_pedido?pedido_id=eq.${pedId}&order=creado_en.asc`, {
        headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
      });
      const res = await r.json();
      if (Array.isArray(res)) setMsgsChatCli(res);
    } catch (e) {}
  };
  
  useEffect(() => {
    const pedActivo = chatPedidoCli || (datosCli?.pedidos || []).find(
      (p) => p.estado !== 'Completado' && p.estado !== 'Cancelado' && (p.rider_nombre || p.tipo_entrega === 'DELIVERY')
    );
    if (!pedActivo?.id) return;

    cargarMsgsCli(pedActivo.id);

    let ws = null;
    let hb = null;
    try {
      const wsHost = SUPABASE_URL.replace('https://', 'wss://') + `/realtime/v1/websocket?apikey=${SUPABASE_KEY}&vsn=1.0.0`;
      ws = new WebSocket(wsHost);
      ws.onopen = () => {
        ws.send(JSON.stringify({
          topic: `realtime:public:mensajes_pedido:pedido_id=eq.${pedActivo.id}`,
          event: 'phx_join',
          payload: {
            config: {
              postgres_changes: [{ event: 'INSERT', schema: 'public', table: 'mensajes_pedido', filter: `pedido_id=eq.${pedActivo.id}` }]
            }
          },
          ref: '1'
        }));
        hb = setInterval(() => {
          if (ws && ws.readyState === 1) {
            ws.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: 'hb' }));
          }
        }, 25000);
      };
      ws.onmessage = (ev) => {
        try {
          const data = JSON.parse(ev.data);
          const nuevo = data?.payload?.data?.record || data?.payload?.record;
          if (nuevo && Number(nuevo.pedido_id) === Number(pedActivo.id)) {
            setMsgsChatCli((prev) => (prev.some((m) => m.id === nuevo.id) ? prev : [...prev, nuevo]));
            if (String(nuevo.emisor || '').toLowerCase() !== 'cliente' && !chatPedidoCli) {
              setChatPedidoCli(pedActivo);
            }
          }
        } catch (e) {}
      };
    } catch (e) {}

    const respaldo = setInterval(() => cargarMsgsCli(pedActivo.id), 10000);
    return () => {
      clearInterval(respaldo);
      if (hb) clearInterval(hb);
      if (ws) try { ws.close(); } catch (e) {}
    };
  }, [chatPedidoCli?.id, datosCli?.pedidos?.length]);
  const enviarMsgCli = async (textoOverride) => {
    const msg = String(textoOverride ?? txtChatCli).trim();
    if (!msg || !chatPedidoCli?.id || enviandoChatCli || !SUPABASE_URL) return;
    setEnviandoChatCli(true);
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/mensajes_pedido`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json',
          Prefer: 'return=representation'
        },
        body: JSON.stringify({
          pedido_id: chatPedidoCli.id,
          emisor: 'cliente',
          texto: msg
        })
      });
      const creado = await r.json();
      if (!textoOverride) setTxtChatCli('');
      if (Array.isArray(creado) && creado[0]) {
        setMsgsChatCli((prev) => (prev.some((m) => m.id === creado[0].id) ? prev : [...prev, creado[0]]));
      } else {
        await cargarMsgsCli(chatPedidoCli.id);
      }
    } catch (e) {} finally {
      setEnviandoChatCli(false);
    }
  };

  const VERSION_LOCAL_APP = '1.0.0';
const [sucursales, setSucursales] = useState([{ id: 1, nombre: 'Sede Principal', direccion: '', activa: true }]);
const [sucursalActiva, setSucursalActiva] = useState({ id: 1, nombre: 'Sede Principal', direccion: '', activa: true });
const [mostrarSelSucursal, setMostrarSelSucursal] = useState(false);
  
  const [pedidosAdmin, setPedidosAdmin] = useState([]);
  const [carrito, setCarrito] = useState([]);
  const [tipoEntrega, setTipoEntrega] = useState('DELIVERY');
  const [metodoPago, setMetodoPago] = useState('Yape');
    const [propina, setPropina] = useState(0);
    const [propinaTexto, setPropinaTexto] = useState('');
  const [distrito, setDistrito] = useState('');
  const [direccion, setDireccion] = useState('');
  const [gpsCliente, setGpsCliente] = useState(null);
  const [calculandoRuta, setCalculandoRuta] = useState(false);
  const [notas, setNotas] = useState('');
  const [comprobanteUrl, setComprobanteUrl] = useState('');
  const [subiendoComp, setSubiendoComp] = useState(false);
    const [comprobantePropinaUrl, setComprobantePropinaUrl] = useState('');
  const [subiendoCompPropina, setSubiendoCompPropina] = useState(false);
  const [alertaVerifPago, setAlertaVerifPago] = useState('');
    const [nroOperacionPago, setNroOperacionPago] = useState('')
        const verificarCapturaMonto = async (dataUri, montoEsperado, etiqueta = 'pago') => {
    try {
      if (typeof window === 'undefined') return '';
      setNroOperacionPago('');

      if (!window.Tesseract) {
        await new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error('Tiempo agotado cargando lector')), 12000);
          const s = document.createElement('script');
         s.src = ['https:', '', 'unpkg.com', 'tesseract.js@5.0.5', 'dist', 'tesseract.min.js'].join('/');
          s.onload = () => { clearTimeout(timer); resolve(); };
          s.onerror = () => { clearTimeout(timer); reject(new Error('No se pudo cargar el lector')); };
          document.head.appendChild(s);
        });
      }

      const resOcr = await window.Tesseract.recognize(dataUri, 'spa');
      const rawText = resOcr?.data?.text || '';
      const textoNorm = rawText.replace(/\s+/g, ' ').replace(/,/g, '.').toLowerCase();

      // 1. VALIDAR QUE SEA UN COMPROBANTE REAL DE YAPE O PLIN (Rechaza fotos de personas/objetos)
      const esFormatoYapePlin =
        /yape|yapeaste|plin|plinear|operaci[oó]n|operacion|c[oó]digo de seguridad|destino|datos de la transacci[oó]n|bcp|interbank|bbva|scotiabank/.test(textoNorm);

      if (textoNorm.length < 15 || !esFormatoYapePlin) {
        return 'La foto que intentas subir no pertenece al formato de comprobante Yape o Plin.';
      }

      // 2. VALIDAR FECHA DE HOY (Hora Perú UTC-5)
      const hoyPeru = new Date(Date.now() - 5 * 60 * 60 * 1000);
      const dia = hoyPeru.getUTCDate();
      const diaPad = String(dia).padStart(2, '0');
      const mesNum = hoyPeru.getUTCMonth() + 1;
      const mesPad = String(mesNum).padStart(2, '0');
      const mesesCortos = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
      const mesTxt = mesesCortos[hoyPeru.getUTCMonth()];

      const fechaValida =
        new RegExp(`\\b0?${dia}\\s*(de\\s*)?${mesTxt}`, 'i').test(textoNorm) ||
        textoNorm.includes(`${diaPad}/${mesPad}`) ||
        textoNorm.includes(`${dia}/${mesPad}`) ||
        textoNorm.includes(`${diaPad}-${mesPad}`);

      if (!fechaValida) {
        return `La fecha de la captura no corresponde a hoy (${diaPad} ${mesTxt}). Sube un comprobante de hoy.`;
      }

      // 3. VALIDAR NÚMERO DE OPERACIÓN Y QUE NO ESTÉ REPETIDO EN SUPABASE
      const matchOp = rawText.match(/(?:operaci[oó]n|operacion|op\.?|referencia|nro\.?)\s*[:#-]?\s*(\d{6,12})/i) || rawText.match(/\b(\d{7,10})\b/);
      const nroOp = matchOp ? matchOp[1] : '';
      if (!nroOp) {
        return 'No se detectó el Nro. de operación en el comprobante Yape o Plin.';
      }

      const chkDup = await apiSupabase(`pedidos?nro_operacion_pago=eq.${nroOp}&select=id,numero_pedido`);
      if (Array.isArray(chkDup) && chkDup.length > 0) {
        return `Captura duplicada: el Nro. de operación ${nroOp} ya fue usado en el pedido #${chkDup[0].numero_pedido}.`;
      }
      setNroOperacionPago(nroOp);

      // 4. VALIDAR MONTO EXACTO (Salvo si eligió pago mixto Yape + Efectivo)
      const mStr = Number(montoEsperado).toFixed(2);
      const mEnt = String(Math.floor(Number(montoEsperado)));
      const coincideMonto =
        textoNorm.includes(mStr) ||
        (Number(montoEsperado) % 1 === 0 && new RegExp(`s/?\\s*${mEnt}(?:\\.00)?\\b`).test(textoNorm));

      if (!coincideMonto && metodoPago !== 'Yape + Efectivo') {
        return `Monto incorrecto: el pedido es por S/ ${mStr} y la captura no coincide.`;
      }

      return '';
    } catch (e) {
      return 'No se pudo verificar la captura. Asegúrate de subir un comprobante nítido de Yape o Plin.';
    }
  };
  
  const [cargando, setCargando] = useState(false);
  const puertaAvisadaRef = useRef({});
  useEffect(() => {
  if (usuario?.id) {
    AsyncStorage.setItem(`carrito_club_${usuario.id}`, JSON.stringify(carrito)).catch(() => {});
  }
}, [carrito, usuario?.id]);
  
    useEffect(() => {
    AsyncStorage.getItem('session_club_sazon').then(s => {
      if (s) {
        const parsed = JSON.parse(s);
        setUsuario(parsed.perfil);
        setRol(parsed.tipo);
        iniciarOneSignalWeb({ ...parsed.perfil, rol: parsed.tipo });
        if (parsed.perfil?.foto_url) {
          setFotoPerfil(parsed.perfil.foto_url);
        } else if (parsed.perfil?.id) {
          AsyncStorage.getItem(`foto_perfil_${parsed.perfil.id}`).then(f => { if (f) setFotoPerfil(f); });
        }
      }
    });
        cargarBase();
    const tBase = setInterval(cargarBase, 2000);
    return () => clearInterval(tBase);
  }, []);

  useEffect(() => {
    if (!usuario?.id) return;
    iniciarOneSignalWeb({ ...usuario, rol: rol || usuario.rol || 'cliente' });
    if (usuario.foto_url) setFotoPerfil(usuario.foto_url);
    AsyncStorage.getItem(`carrito_club_${usuario.id}`).then(cStr => {
  if (cStr) {
    const arr = JSON.parse(cStr);
    if (Array.isArray(arr)) setCarrito(arr);
  } else {
    setCarrito([]);
  }
}).catch(() => {});
    
    cargarTodoUsuario();
    const t = setInterval(cargarTodoUsuario, 2000);
    return () => clearInterval(t);
      }, [usuario?.id, rol, modoClienteRider, sucursalTablet?.id]);

  useEffect(() => {
    const lista = datosCli.pedidos || [];
    lista.forEach(p => {
      if (p.estado_rider === 'En la puerta' && !p.recibido_cliente && !puertaAvisadaRef.current[p.id]) {
        puertaAvisadaRef.current[p.id] = true;
        reproducirTimbreAlerta();
        mostrarNotificacionLocalNativa('¡Tu repartidor está en la puerta!', `${p.rider_nombre || 'Tu motorizado'} llegó con tu pedido ${p.numero_pedido}.`);
        mostrarAviso('🛵 ¡Tu repartidor está en la puerta!', `${p.rider_nombre || 'Tu motorizado'} ha llegado con tu pedido ${p.numero_pedido}. Por favor sal a recibirlo.`);
      }
    });
  }, [datosCli.pedidos]);

  async function cambiarFotoPerfil() {
    try {
      const dataUrl = await seleccionarYComprimirAvatar();
      if (!dataUrl) return;
      setFotoPerfil(dataUrl);
      if (usuario?.id) {
        await AsyncStorage.setItem(`foto_perfil_${usuario.id}`, dataUrl);
        await actualizarFotoPerfilNube(usuario.id, dataUrl);
        const actualizado = { ...usuario, foto_url: dataUrl };
        setUsuario(actualizado);
        await AsyncStorage.setItem('session_club_sazon', JSON.stringify({ tipo: rol, perfil: actualizado }));
      }
      mostrarAviso('Foto actualizada', 'Tu foto de perfil se guardó en la nube para cualquier dispositivo.');
    } catch (e) {
      mostrarAviso('Error al subir', e.message || 'Intenta con otra imagen más ligera.');
    }
  }

    async function cargarBase() {
    try {
      const [cat, pr, rec, cfg, sucs] = await Promise.all([
        obtenerCatalogo(true),
        obtenerPromociones(true),
        obtenerRecompensas(),
        obtenerConfigPagos(),
        cargarSucursales()
      ]);
      setCatalogo(cat || []);
      setPromos(pr || []);
      setRecompensas(rec || []);
      if (cfg) setCfgPagos(prev => ({ ...prev, ...cfg }));
      const activas = (sucs || []).filter(s => s.activa !== false);
      if (activas.length > 0) {
        setSucursales(activas);
        setSucursalActiva(prev => activas.find(s => s.id === prev?.id) || activas[0]);
      }
    } catch (e) {}
    }
  
    async function cargarTodoUsuario() {
    try {
      await cargarBase();
          if (rol === 'administrador' || rol === 'repartidor' || sucursalTablet) {
            
        const pAdm = await obtenerPedidosAdmin();
        setPedidosAdmin(pAdm || []);
      }
      if (usuario?.id) {
        const d = await obtenerDatosCliente(usuario.id);
        setDatosCli(d);
        if (d.foto_url) setFotoPerfil(d.foto_url);
      }
    } catch (e) {}
  }

  async function manejarLogin(cred) {
    setCargando(true);
    try {
            const res = await ingresarUsuario({ ...cred, telefono: String(cred.telefono || '').trim() });
      setUsuario(res.perfil);
      setRol(res.tipo);
      setModoClienteRider(true);
      setFotoPerfil(res.perfil?.foto_url || null);
      await AsyncStorage.setItem('session_club_sazon', JSON.stringify(res));
      await pedirPermisoPushWeb({ ...res.perfil, rol: res.tipo });
    } catch (e) {
      mostrarAviso('Error al ingresar', e.message);
    } finally {
      setCargando(false);
    }
  }

  async function manejarRegistro(datos) {
    setCargando(true);
    try {
      const res = await registrarUsuario(datos);
      setUsuario(res.perfil);
      setRol('cliente');
      setFotoPerfil(null);
      await AsyncStorage.setItem('session_club_sazon', JSON.stringify({ tipo: 'cliente', perfil: res.perfil }));
      await pedirPermisoPushWeb({ ...res.perfil, rol: 'cliente' });
      mostrarAviso('¡Bienvenido!', res.mensaje);
    } catch (e) {
      mostrarAviso('Error al registrar', e.message);
    } finally {
      setCargando(false);
    }
  }

  async function cerrarSesion() {
    await AsyncStorage.removeItem('session_club_sazon');
    setUsuario(null);
    setRol(null);
    setModoClienteRider(true);
    setFotoPerfil(null);
    setCarrito([]);
    setVista('inicio');
    setPantallaAuth('login');
  }

  function agregarAlCarrito(item, esPromo = false) {
    const estadoLocal = verificarEstadoLocalPeru(cfgPagos);
    setCarrito(prev => {
      const idx = prev.findIndex(x => x.id === item.id && Boolean(x.es_promo) === esPromo);
      if (idx >= 0) {
        const copia = [...prev];
        copia[idx] = { ...copia[idx], cantidad: copia[idx].cantidad + 1 };
        return copia;
      }
      return [...prev, { id: item.id, nombre: item.nombre || item.titulo, precio: Number(item.precio), cantidad: 1, stock: item.stock, es_promo: esPromo, imagen_url: item.imagen_url || '' }];
    });
    mostrarAviso(
      estadoLocal.cerrado ? 'Guardado en carrito' : 'Agregado',
      estadoLocal.cerrado
        ? `${item.nombre || item.titulo} se guardó en tu carrito. Abrimos de ${cfgPagos.hora_apertura || '12:00'} a ${cfgPagos.hora_cierre || '23:00'} (hora Perú).`
        : `${item.nombre || item.titulo} añadido al carrito.`
    );
  }
    function cambiarCantidad(idx, delta) {
    setCarrito(prev => {
      const copia = [...prev];
      const nueva = copia[idx].cantidad + delta;
      if (nueva <= 0) { copia.splice(idx, 1); return copia; }
      copia[idx] = { ...copia[idx], cantidad: nueva };
      return copia;
    });
  }

  function eliminarDelCarrito(idx) {
    setCarrito(prev => prev.filter((_, i) => i !== idx));
  }

  async function obtenerUbicacionCliente() {
    if (Platform.OS !== 'web') {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          return mostrarAviso('Permiso GPS', 'Activa el permiso de ubicación en tu teléfono para calcular tu delivery.');
        }
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setGpsCliente({ lat, lng });
        if (!direccion.trim()) setDireccion(`Ubicación GPS (${lat.toFixed(5)}, ${lng.toFixed(5)})`);
        mostrarAviso('Ubicación actual capturada', 'Tu dirección GPS se usará para calcular el delivery y guiar al repartidor.');
      } catch (e) {
        mostrarAviso('GPS no disponible', 'Activa el GPS del teléfono o ingresa tu distrito y dirección manualmente.');
      }
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      return mostrarAviso('GPS no disponible', 'Ingresa tu distrito y dirección manualmente.');
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setGpsCliente({ lat, lng });
        if (!direccion.trim()) setDireccion(`Ubicación GPS (${lat.toFixed(5)}, ${lng.toFixed(5)})`);
        mostrarAviso('Ubicación actual capturada', 'Tu dirección GPS se usará para calcular el delivery y guiar al repartidor.');
      },
      () => mostrarAviso('Permiso GPS', 'Activa la ubicación en tu navegador para detectar tu dirección actual.'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

    async function calcularRutaDireccionManual() {
    const dirTxt = `${direccion.trim()} ${distrito.trim()}`.trim();
    const latLocal = Number(cfgPagos.local_lat || -12.0697);
    const lngLocal = Number(cfgPagos.local_lng || -77.0338);
    const tBase = Number(cfgPagos.tarifa_base || 4);
    const tKm = Number(cfgPagos.tarifa_km || 1.5);

    if (gpsCliente && (!dirTxt || dirTxt.startsWith('Ubicación GPS'))) {
      const km = calcularDistanciaKm(latLocal, lngLocal, gpsCliente.lat, gpsCliente.lng);
      const costo = Number((tBase + km * tKm).toFixed(2));
      return mostrarAviso('✅ Distancia GPS calculada', `Distancia: ${km.toFixed(1)} km\nCosto delivery: S/ ${costo.toFixed(2)}`);
    }

    if (dirTxt.length < 4) {
      return mostrarAviso('Falta dirección', 'Escribe tu calle/avenida y distrito o toca "USAR MI UBICACIÓN ACTUAL (GPS)".');
    }

    setCalculandoRuta(true);
    try {
      let lat = null;
      let lng = null;
      const rPhoton = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(dirTxt)}&limit=1`);
      if (rPhoton.ok) {
        const dPh = await rPhoton.json();
        const coords = dPh?.features?.at(0)?.geometry?.coordinates;
        if (Array.isArray(coords) && coords.length >= 2) {
          lng = Number(coords[0]);
          lat = Number(coords[1]);
        }
      }
            if (lat === null || lng === null) {
        const rNom = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(dirTxt)}`, {
          headers: { 'Accept-Language': 'es' }
        });
        if (rNom.ok) {
          const dNom = await rNom.json();
          if (Array.isArray(dNom) && dNom.length > 0) {
            lat = parseFloat(dNom[0].lat);
            lng = parseFloat(dNom[0].lon);
          }
        }
      }
      if (lat !== null && lng !== null && !Number.isNaN(lat) && !Number.isNaN(lng)) {
        setGpsCliente({ lat, lng });
        const km = calcularDistanciaKm(latLocal, lngLocal, lat, lng);
        const costo = Number((tBase + km * tKm).toFixed(2));
        mostrarAviso('✅ Distancia calculada', `Distancia estimada: ${km.toFixed(1)} km\nCosto delivery: S/ ${costo.toFixed(2)}`);
      } else {
        mostrarAviso('Dirección no ubicada', 'Verifica el nombre de la calle o toca "USAR MI UBICACIÓN ACTUAL (GPS)".');
      }
    } catch (e) {
      mostrarAviso('Aviso', 'Usa el botón "USAR MI UBICACIÓN ACTUAL (GPS)" para calcular la tarifa exacta al instante.');
    } finally {
      setCalculandoRuta(false);
    }
    }
  
    const subtotal = carrito.reduce((acc, x) => acc + Number(x.precio) * x.cantidad, 0);
  const distanciaKm = (tipoEntrega === 'DELIVERY' && gpsCliente)
    ? calcularDistanciaKm(Number(cfgPagos.local_lat || -12.0697), Number(cfgPagos.local_lng || -77.0338), gpsCliente.lat, gpsCliente.lng)
    : 0;
  const costoDelivery = tipoEntrega === 'DELIVERY'
    ? Number((Number(cfgPagos.tarifa_base || 4) + distanciaKm * Number(cfgPagos.tarifa_km || 1.5)).toFixed(2))
    : 0;
    const propinaAplicada = (tipoEntrega === 'DELIVERY' && (metodoPago === 'Yape' || metodoPago === 'Plin')) ? Number(propina || 0) : 0;
  const totalFinal = subtotal + costoDelivery + propinaAplicada;
  const estadoLocalActual = verificarEstadoLocalPeru(cfgPagos);

  async function enviarPedido() {
    if (estadoLocalActual.cerrado) {
      return mostrarAviso(
        '🔴 Local cerrado',
        `En este momento estamos cerrados (hora Perú: ${estadoLocalActual.horaPeru}). Nuestro horario de atención es de ${cfgPagos.hora_apertura || '12:00'} a ${cfgPagos.hora_cierre || '23:00'}. ¡Tu carrito queda guardado!`
      );
    }
    if (!carrito.length) return mostrarAviso('Carrito vacío', 'Agrega productos antes de pedir.');
    if (tipoEntrega === 'DELIVERY' && !direccion.trim() && !gpsCliente) {
      return mostrarAviso('Falta dirección', 'Usa tu ubicación GPS actual o escribe tu dirección de entrega.');
    }
      const esPagoDigital = metodoPago === 'Yape' || metodoPago === 'Plin' || metodoPago === 'Yape + Efectivo';
  if (esPagoDigital && !comprobanteUrl) {
    return mostrarAviso('Falta captura de pago', `Por favor adjunta la captura de transferencia ${metodoPago} antes de confirmar.`);
  }
  if ((metodoPago === 'Yape' || metodoPago === 'Plin') && alertaVerifPago) {
    return mostrarAviso(
      '🚨 Monto incompleto',
      `${alertaVerifPago}\n\nSi vas a pagar una parte por Yape/Plin y el resto en efectivo, cambia el método de pago a "Yape + Efectivo".`
    );
  }
    
    setCargando(true);
    try {
      const textoDir = `${direccion.trim()}${distrito.trim() ? ' - ' + distrito.trim() : ''}`.trim();
      const mapsHost = 'https://google.com';
      const linkMaps = gpsCliente
        ? `${mapsHost}?q=${gpsCliente.lat},${gpsCliente.lng}`
        : `${mapsHost}/search/?api=1&query=${encodeURIComponent(textoDir)}`;
      const dirCompleta = tipoEntrega === 'DELIVERY' ? `${direccion.trim() || 'Ubicación GPS'}|${linkMaps}` : 'Recojo en local';
      const pedCreado = await crearNuevoPedido({
        cliente_id: usuario.id,
        sucursal_id: sucursalActiva?.id || 1,
        tipo_entrega: tipoEntrega,
        metodo_pago: metodoPago,
        distrito: tipoEntrega === 'DELIVERY' ? (distrito.trim() || 'Delivery GPS') : 'Local',
        direccion: dirCompleta,
        subtotal,
        costo_delivery: costoDelivery,
        propina: propinaAplicada,
        total: totalFinal,
                notas: `${notas.trim()}${alertaVerifPago ? ` | ${alertaVerifPago}` : ''}${comprobanteUrl ? ` | COMPROBANTE: ${comprobanteUrl}` : ''}${comprobantePropinaUrl ? ` | COMPROBANTE_PROPINA: ${comprobantePropinaUrl}` : ''}`.trim(),
      }, carrito);
      setCarrito([]);
      setNotas('');
      setComprobanteUrl('');
      setPropina(0);
      setPropinaTexto('');
            setComprobantePropinaUrl('');
      setAlertaVerifPago('');
      setFiltroPedCli('Activos');
      if (pedCreado?.id) {
        setDatosCli(prev => ({
          ...prev,
          pedidos: [pedCreado, ...(prev.pedidos || []).filter(x => x.id !== pedCreado.id)]
        }));
      }
      setVista('pedidos');
      cargarTodoUsuario();
      mostrarAviso('¡Pedido enviado!', `Tu pedido ${pedCreado?.numero_pedido || ''} fue recibido y ya aparece en Mis Pedidos.`);
    } catch (e) {
      mostrarAviso('Error al pedir', e.message);
    } finally {
      setCargando(false);
    }
  }
    function clienteConfirmaRecepcion(ped) {
    pedirConfirmacion(
      'Confirmar recepción de pedido',
      `¿Confirmas que recibiste correctamente tu pedido ${ped.numero_pedido}? Se acreditarán tus puntos ganados y se habilitará el cierre al repartidor.`,
      async () => {
        setCargando(true);
        try {
          const pts = await confirmarRecepcionYDarPuntos(ped);
          await cargarTodoUsuario();
          mostrarAviso('¡Pedido recibido!', pts > 0 ? `Sumaste +${pts} puntos a tu cuenta.` : 'Recepción confirmada.');
        } catch (e) { mostrarAviso('Aviso', e.message); } finally { setCargando(false); }
      }
    );
  }

  function clienteCanjea(rec) {
      const estadoLocal = verificarEstadoLocalPeru(cfgPagos);
  if (estadoLocal.cerrado) {
    return mostrarAviso(
      'Local cerrado',
      estadoLocal.motivo === 'manual'
        ? 'El restaurante se encuentra cerrado temporalmente. No se pueden canjear premios ahora.'
        : `Nuestro horario de atención es de ${cfgPagos.hora_apertura || '12:00 PM'} a ${cfgPagos.hora_cierre || '11:00 PM'}. Vuelve dentro del horario para canjear.`
    );
  }
    const req = Number(rec.puntos_requeridos || 0);
    const saldoRestante = Math.max(0, Number(datosCli.puntos || 0) - req);
    pedirConfirmacion(
      'Confirmar canje de recompensa',
      `¿Confirmas el canje de "${rec.titulo}"?\n\n• Se descontarán: ${req} puntos\n• Saldo restante: ${saldoRestante} puntos`,
      async () => {
        setCargando(true);
        try {
          await canjearRecompensaCliente(usuario.id, rec);
          await cargarTodoUsuario();
          mostrarAviso('¡Canje solicitado!', `Has canjeado: ${rec.titulo}. Muestra este canje en el local o en tu pedido.`);
        } catch (e) { mostrarAviso('No disponible', e.message); } finally { setCargando(false); }
      }
    );
  }
  if (!usuario && !sucursalTablet) {
    return (
      <SafeAreaView style={styles.pantallaCompleta}>
        <VentanaAviso />
        {pantallaAuth === 'bienvenida' && (
          <PantallaBienvenida irALogin={() => setPantallaAuth('login')} irARegistro={() => setPantallaAuth('registro')} />
        )}
                        {pantallaAuth === 'login' && (
          <PantallaLogin
            alIngresar={manejarLogin}
            irARegistro={() => setPantallaAuth('registro')}
            irARecuperar={() => setPantallaAuth('recuperar')}
            irABienvenida={() => setPantallaAuth('bienvenida')}
            abrirTablet={async () => {
              setErrorTabPin('');
              setPinTabInput('');
              setModalTabletLogin(true);
              try {
                const r = await fetch(`${SUPABASE_URL}/rest/v1/sucursales?select=id,nombre,direccion,pin_recepcion&order=id.asc`, {
                  headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
                });
                const lista = await r.json();
                if (Array.isArray(lista)) {
                  setSucursalesListaTab(lista);
                  if (lista.length > 0) setSucSelTab(lista[0]);
                }
              } catch (e) {}
            }}
            cargando={cargando}
          />
        )}


        {pantallaAuth === 'registro' && (
          <PantallaRegistro alRegistrar={manejarRegistro} irALogin={() => setPantallaAuth('login')} cargando={cargando} />
        )}
        {pantallaAuth === 'recuperar' && (
          <PantallaRecuperar irALogin={() => setPantallaAuth('login')} />
        )}
     {modalTabletLogin && (
       <Modal visible={true} animationType="slide" transparent onRequestClose={() => setModalTabletLogin(false)}>
       
                    <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: 20 }}>
            <View style={{ backgroundColor: '#12151C', borderRadius: 22, borderWidth: 1.5, borderColor: DORADO, padding: 20, gap: 12 }}>
              <Text style={{ color: DORADO, fontSize: 16, fontWeight: '900', textAlign: 'center' }}>
                📟 ACCESO CAJERO / TURNO SUCURSAL
              </Text>
              <Text style={{ color: '#9CA3AF', fontSize: 12, textAlign: 'center' }}>
                Selecciona tu sede e ingresa tu usuario y contraseña de cajero
              </Text>

              <View style={{ gap: 8 }}>
                {sucursalesListaTab.map((s) => {
                  const sel = sucSelTab?.id === s.id;
                  return (
                    <TouchableOpacity
                      key={s.id}
                      onPress={() => { setSucSelTab(s); setErrorTabPin(''); }}
                      style={{
                        backgroundColor: sel ? '#1E293B' : '#181C24',
                        borderWidth: 1.5,
                        borderColor: sel ? DORADO : '#2D3545',
                        borderRadius: 12,
                        padding: 11
                      }}
                    >
                      <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 14 }}>{sel ? '✅ ' : '🏪 '}{s.nombre}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TextInput
                value={userTabInput}
                onChangeText={(t) => { setUserTabInput(t); setErrorTabPin(''); }}
                placeholder="Usuario de cajero (ej. maria_lurin)"
                placeholderTextColor="#6B7280"
                autoCapitalize="none"
                style={{ backgroundColor: '#181C24', color: '#FFFFFF', borderWidth: 1, borderColor: '#334155', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14 }}
              />

              <TextInput
                value={pinTabInput}
                onChangeText={(t) => { setPinTabInput(t); setErrorTabPin(''); }}
                placeholder="Contraseña del cajero"
                placeholderTextColor="#6B7280"
                secureTextEntry
                style={{ backgroundColor: '#181C24', color: '#FFFFFF', borderWidth: 1, borderColor: '#334155', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14 }}
              />

              {errorTabPin ? <Text style={{ color: '#FCA5A5', fontSize: 12, textAlign: 'center', fontWeight: '800' }}>{errorTabPin}</Text> : null}

              <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
                <TouchableOpacity
                  onPress={() => setModalTabletLogin(false)}
                  style={{ flex: 1, backgroundColor: '#1E293B', paddingVertical: 13, borderRadius: 12, alignItems: 'center' }}
                >
                  <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 13 }}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={async () => {
                    if (!sucSelTab) return setErrorTabPin('Selecciona una sucursal.');
                    const uLim = String(userTabInput || '').trim().toLowerCase();
                    const pLim = String(pinTabInput || '').trim();
                    if (!uLim || !pLim) return setErrorTabPin('Ingresa tu usuario y contraseña de cajero.');
                    try {
                      const rCaj = await fetch(
                        `${SUPABASE_URL}/rest/v1/cajeros_sucursal?sucursal_id=eq.${sucSelTab.id}&usuario=eq.${encodeURIComponent(uLim)}&password=eq.${encodeURIComponent(pLim)}&activo=eq.true&select=*`,
                        { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } }
                      );
                      const listaCaj = await rCaj.json();
                      if (!Array.isArray(listaCaj) || listaCaj.length === 0) {
                        return setErrorTabPin('Usuario o contraseña incorrectos para esta sucursal.');
                      }
                      const cajeroObj = listaCaj[0];
                      setModalTabletLogin(false);
                      setUserTabInput('');
                      setPinTabInput('');
                      setSucursalTablet({
                        ...sucSelTab,
                        cajero_id: cajeroObj.id,
                        cajero_nombre: cajeroObj.nombre_cajero,
                        cajero_usuario: cajeroObj.usuario
                      });
                      try { await cargarTodoUsuario(); } catch (e) {}
                    } catch (e) {
                      setErrorTabPin('Error al verificar cajero.');
                    }
                  }}
                  style={{ flex: 1, backgroundColor: DORADO, paddingVertical: 13, borderRadius: 12, alignItems: 'center' }}
                >
                  <Text style={{ color: '#000000', fontWeight: '900', fontSize: 13 }}>Iniciar Turno</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
          </View>
        </Modal>
                  )}
      </SafeAreaView>
    );
  }

  if (rol === 'administrador' || sucursalTablet) {
    return (
      <SafeAreaView style={styles.pantallaCompleta}>
        <VentanaAviso />
        <VistaAdmin
          usuario={usuario || { nombre: `Tablet ${sucursalTablet?.nombre || ''}`, rol: 'recepcion' }}
          pedidos={pedidosAdmin}
          recargar={cargarTodoUsuario}
          onConfirmarAdmin={async (p, del) => { await actualizarEstadoPedidoAdmin(p, del ? 'Listo' : 'Aceptado'); await cargarTodoUsuario(); }}
          onCompletar={async (p) => { await confirmarRecepcionYDarPuntos(p); await cargarTodoUsuario(); }}
          onCancelar={async (p) => { await cancelarPedidoYDescontar(p); await cargarTodoUsuario(); }}
          cerrarSesion={() => { setSucursalTablet(null); cerrarSesion(); }}
          cargando={cargando}
          sucursalTablet={sucursalTablet}
        />
      </SafeAreaView>
    );
  }
            if (rol === 'repartidor' && !modoClienteRider) {
    return (
      <SafeAreaView style={styles.pantallaCompleta}>
        <VentanaAviso />
        <VistaRider
          usuario={usuario}
          pedidos={pedidosAdmin}
          recargar={cargarTodoUsuario}
          cerrarSesion={cerrarSesion}
          irAModoCliente={() => setModoClienteRider(true)}
        />
      </SafeAreaView>
    );
  }

  const accesosInicio = [
    { id: 'menu', tipo: 'menu', titulo: 'Menú' },
    { id: 'promos', tipo: 'promos', titulo: 'Promociones' },
    { id: 'ofertas', tipo: 'ofertas', titulo: 'Ofertas' },
    { id: 'novedades', tipo: 'novedades', titulo: 'Novedades' },
    { id: 'puntos', tipo: 'puntos', titulo: 'Puntos' },
    { id: 'canjes', tipo: 'canjes', titulo: 'Canjes' },
    { id: 'carrito', tipo: 'carrito', titulo: 'Carrito' },
    { id: 'pedidos', tipo: 'pedidos', titulo: 'Pedidos' },
    { id: 'cuenta', tipo: 'cuenta', titulo: 'Mi cuenta' }
  ];

  const listaCatsCliente = ['Todas', ...(Array.isArray(cfgPagos.categorias_lista) ? cfgPagos.categorias_lista : categorias.filter(c => c !== 'Todas'))];
      const peruNow = obtenerHoraPeru();
  const enTurnoDia = estaDentroRangoMinutos(
    peruNow.totalMinutos,
    cfgPagos.turno_dia_apertura || '06:00 AM',
    cfgPagos.turno_dia_cierre || '12:00 PM',
    6 * 60,
    12 * 60
  );
  const enTurnoNoche = estaDentroRangoMinutos(
    peruNow.totalMinutos,
    cfgPagos.turno_noche_apertura || '07:00 PM',
    cfgPagos.turno_noche_cierre || '12:00 AM',
    19 * 60,
    0
  );
  const turnoActual = enTurnoDia ? 'Día' : enTurnoNoche ? 'Noche' : 'Día';

  const prodPorTurno = catalogo.filter(p => {
    const t = (p.turno || 'Ambos').trim();
    return t === 'Ambos' || t === turnoActual;
  });
  const prodFiltrados = catActiva === 'Todas'
    ? prodPorTurno
    : prodPorTurno.filter(p => (p.categoria || '').toLowerCase() === catActiva.toLowerCase());

  const cantTotalCarrito = carrito.reduce((a, x) => a + x.cantidad, 0);
  const pedidosActivos = (datosCli.pedidos || []).filter(p => p.estado !== 'Completado' && p.estado !== 'Cancelado');
  const fuenteElegante = Platform.OS === 'web' ? 'Georgia, "Times New Roman", serif' : 'serif';

  return (
    <SafeAreaView style={styles.pantallaCompleta}>
      <VentanaAviso />
      <Modal transparent animationType="fade" visible={Boolean(promoDetalle)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.82)', justifyContent: 'center', alignItems: 'center', padding: 20 }}>
          {promoDetalle && (
            <View style={{ width: '100%', maxWidth: 380, backgroundColor: TARJETA, borderWidth: 1.5, borderColor: ROJO, borderRadius: 18, overflow: 'hidden' }}>
              <Image
                source={promoDetalle.imagen_url && promoDetalle.imagen_url.includes('http') ? { uri: promoDetalle.imagen_url } : BANNER_COMIDA}
                style={{ width: '100%', height: 190 }}
                resizeMode="cover"
              />
              <View style={{ padding: 16 }}>
                <Text style={{ color: '#FFF', fontSize: 19, fontWeight: '900', marginBottom: 6 }}>{promoDetalle.titulo}</Text>
                <Text style={{ color: '#D1D5DB', fontSize: 13, marginBottom: 12 }}>{promoDetalle.descripcion || 'Especialidad preparada al momento en El Sazón Oriental.'}</Text>
                {promoDetalle.tipo !== 'novedad' && (
                  <View>
                    <Text style={{ color: ROJO, fontSize: 22, fontWeight: '900', marginBottom: 14 }}>S/ {Number(promoDetalle.precio).toFixed(2)}</Text>
                    <TouchableOpacity style={styles.boton} onPress={() => { agregarAlCarrito(promoDetalle, true); setPromoDetalle(null); }}>
                      <Text style={styles.textoBoton}>Agregar al carrito</Text>
                    </TouchableOpacity>
                  </View>
                )}
                <TouchableOpacity style={[styles.boton, styles.botonSecundario]} onPress={() => setPromoDetalle(null)}>
                  <Text style={styles.textoBoton}>Cerrar</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </Modal>
      <ScrollView contentContainerStyle={styles.contenido}>
        <NavegacionSuperior
          regresar={vista !== 'inicio' ? () => setVista('inicio') : null}
          irAInicio={() => setVista('inicio')}
          cantidadNotif={pedidosActivos.length}
          abrirNotificaciones={() => setVista('notificaciones')}
          cantidadCarrito={cantTotalCarrito}
          abrirCarrito={() => setVista('carrito')}
        />
        {cfgPagos.version_app && cfgPagos.version_app !== VERSION_LOCAL_APP && !!cfgPagos.url_actualizacion && (
          <View style={{ backgroundColor: '#1E1B4B', borderWidth: 1.5, borderColor: '#60A5FA', borderRadius: 12, padding: 12, marginBottom: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={{ color: '#93C5FD', fontSize: 12, fontWeight: '900' }}>🔄 NUEVA VERSIÓN DISPONIBLE ({cfgPagos.version_app})</Text>
              <Text style={{ color: '#E5E7EB', fontSize: 11, marginTop: 2 }}>Toca el botón para instalar la última mejora.</Text>
            </View>
            <TouchableOpacity
              style={{ backgroundColor: '#2563EB', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 }}
              onPress={() => Linking.openURL(cfgPagos.url_actualizacion)}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '900' }}>Actualizar App</Text>
            </TouchableOpacity>
          </View>
        )}

        {sucursales.length > 1 && (
          <View style={{ marginBottom: 10 }}>
            <TouchableOpacity
              style={{ backgroundColor: TARJETA, borderWidth: 1, borderColor: DORADO, borderRadius: 12, paddingVertical: 9, paddingHorizontal: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
              onPress={() => setMostrarSelSucursal(!mostrarSelSucursal)}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '800' }}>
                📍 Sucursal: <Text style={{ color: DORADO, fontWeight: '900' }}>{sucursalActiva?.nombre || 'Sede Principal'}</Text>
              </Text>
              <Text style={{ color: DORADO, fontSize: 12, fontWeight: '900' }}>{mostrarSelSucursal ? '▲' : 'Cambiar ▾'}</Text>
            </TouchableOpacity>
            {mostrarSelSucursal && (
              <View style={{ backgroundColor: '#0B0C10', borderWidth: 1, borderColor: BORDE, borderRadius: 12, marginTop: 4, padding: 6 }}>
                {sucursales.map(s => (
                  <TouchableOpacity
                    key={s.id}
                    style={{ paddingVertical: 8, paddingHorizontal: 10, borderRadius: 8, backgroundColor: s.id === sucursalActiva?.id ? '#2A0E0E' : 'transparent' }}
                    onPress={() => {
                      setSucursalActiva(s);
                      setMostrarSelSucursal(false);
                    }}
                  >
                    <Text style={{ color: s.id === sucursalActiva?.id ? DORADO : '#FFFFFF', fontSize: 13, fontWeight: '900' }}>
                      {s.id === sucursalActiva?.id ? '✅ ' : '🏪 '}{s.nombre}
                    </Text>
                    {!!s.direccion && <Text style={{ color: '#9CA3AF', fontSize: 11 }}>{s.direccion}</Text>}
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        )}

        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: estadoLocalActual.cerrado ? '#261013' : '#0E2417',
          borderWidth: 1,
          borderColor: estadoLocalActual.cerrado ? ROJO : '#16A34A',
          borderRadius: 12,
          paddingVertical: 7,
          paddingHorizontal: 12,
          marginBottom: 10
        }}>
          <Text style={{ color: estadoLocalActual.cerrado ? '#FCA5A5' : '#86EFAC', fontWeight: '900', fontSize: 11, textAlign: 'center' }}>
            {estadoLocalActual.cerrado
              ? `🔴 LOCAL CERRADO • Horario Perú: ${cfgPagos.hora_apertura || '12:00'} - ${cfgPagos.hora_cierre || '23:00'}`
              : `🟢 LOCAL ABIERTO • Horario Perú: ${cfgPagos.hora_apertura || '12:00'} - ${cfgPagos.hora_cierre || '23:00'}`}
          </Text>
        </View>

        {vista === 'inicio' && (
          <View>
            {rol === 'repartidor' && (
              <TouchableOpacity
                style={[styles.boton, { backgroundColor: '#1E1E28', borderWidth: 1.5, borderColor: DORADO, marginBottom: 10, paddingVertical: 10 }]}
                onPress={() => setModoClienteRider(false)}
              >
                <Text style={[styles.textoBoton, { color: DORADO }]}>🛵 VOLVER A MI PANEL ORIENTAL RIDERS</Text>
              </TouchableOpacity>
            )}

            <View style={styles.tarjetaPerfilHero}>
              <TouchableOpacity style={styles.avatarClienteBox} onPress={cambiarFotoPerfil}>
                {fotoPerfil ? (
                  <Image source={{ uri: fotoPerfil }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                ) : (
                  <SiluetaBlanca size={36} />
                )}
              </TouchableOpacity>

              <View style={{ flex: 1 }}>
                <Text style={{ color: '#FFF', fontSize: 14, fontWeight: '800' }}>Bienvenido(a),</Text>
                <Text style={styles.nombreDoradoHero} numberOfLines={1}>{usuario.nombre_completo}!</Text>
                <Text style={{ color: '#F3F4F6', fontSize: 11, marginTop: 2 }}>Gracias por ser parte del Club Sazón</Text>
                <TouchableOpacity onPress={cambiarFotoPerfil}>
                  <Text style={{ color: DORADO, fontSize: 10, fontWeight: '800', marginTop: 2 }}>📷 Toca la foto para cambiar</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity style={styles.badgePuntosHero} onPress={() => setVista('puntos')}>
                <Text style={{ fontSize: 22, color: DORADO }}>★</Text>
                <Text style={styles.numeroPuntosDorado}>{datosCli.puntos}</Text>
                <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '800' }}>puntos</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={{ width: '100%', height: 195, position: 'relative', marginBottom: 12, overflow: 'hidden', borderRadius: 16 }} onPress={() => setVista('menu')}>
              <Image source={BANNER_COMIDA} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
              <DegradadoOscuroCard />
              <Text style={{ position: 'absolute', bottom: 8, left: 0, right: 0, textAlign: 'center', color: '#FFFFFF', fontSize: 21, fontStyle: 'italic', fontWeight: '600', fontFamily: fuenteElegante }}>
                ¡Sabor que enamora!
              </Text>
            </TouchableOpacity>

            <View style={styles.cuadricula3}>
              {accesosInicio.map(item => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.itemCuadricula}
                  onPress={() => setVista(item.id)}
                >
                  <View style={styles.iconoCuadriculaBox}>
                    <IconoRojo tipo={item.tipo} />
                  </View>
                  <Text style={styles.textoCuadricula}>{item.titulo}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}
                  {vista === 'menu' && (
          <View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <View>
                <Text style={[styles.titulo, { marginBottom: 2, letterSpacing: 1 }]}>
                  {viendoCategoriasMenu ? 'ELIGE UNA CATEGORÍA' : catActiva === 'Todas' ? 'TODA LA CARTA' : catActiva.toUpperCase()}
                </Text>
                <Text style={{ color: DORADO, fontSize: 11, fontWeight: '800' }}>
                  {turnoActual === 'Dia'
                    ? `☀️ Turno Día (${cfgPagos.turno_dia_apertura || '06:00 AM'} - ${cfgPagos.turno_dia_cierre || '06:00 PM'})`
                    : `🌙 Turno Noche (${cfgPagos.turno_noche_apertura || '07:00 PM'} - ${cfgPagos.turno_noche_cierre || '12:00 AM'})`}
                </Text>
              </View>

              {!viendoCategoriasMenu && (
                <TouchableOpacity
                  onPress={() => setViendoCategoriasMenu(true)}
                  style={{ backgroundColor: '#1F2937', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: DORADO }}
                >
                  <Text style={{ color: DORADO, fontWeight: '900', fontSize: 11 }}>← CATEGORÍAS</Text>
                </TouchableOpacity>
              )}
            </View>

            {viendoCategoriasMenu ? (
              <View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 }}>
                  {listaCatsCliente
                    .filter((c) => c !== 'Todas')
                    .map((cat) => {
                      const low = cat.toLowerCase();
                      const icono = low.includes('combo') ? '🎁' : low.includes('burger') || low.includes('hamburguesa') ? '🍔' : low.includes('alita') || low.includes('pollo') || low.includes('broaster') ? '🍗' : low.includes('salchipapa') || low.includes('papa') ? '🍟' : low.includes('bebida') || low.includes('gaseosa') ? '🥤' : low.includes('perro') ? '🌭' : low.includes('teque') ? '🥟' : '🍽️';
                      return (
                        <TouchableOpacity
                          key={cat}
                          onPress={() => { setCatActiva(cat); setViendoCategoriasMenu(false); }}
                          style={{ width: '48%', backgroundColor: TARJETA, borderRadius: 16, paddingVertical: 20, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: low.includes('combo') ? DORADO : '#27272A', marginBottom: 4 }}
                        >
                          <Text style={{ fontSize: 34, marginBottom: 8 }}>{icono}</Text>
                          <Text style={{ color: low.includes('combo') ? DORADO : '#FFF', fontWeight: '900', fontSize: 14, textAlign: 'center' }}>{cat}</Text>
                        </TouchableOpacity>
                      );
                    })}
                </View>

                <TouchableOpacity
                  onPress={() => { setCatActiva('Todas'); setViendoCategoriasMenu(false); }}
                  style={{ marginTop: 14, backgroundColor: ROJO, paddingVertical: 14, borderRadius: 14, borderWidth: 1, borderColor: DORADO, alignItems: 'center' }}
                >
                  <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 13 }}>📋 VER TODA LA CARTA COMPLETA</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View>
                {prodFiltrados.length === 0 ? (
                  <View style={styles.tarjetaVacia}>
                    <Text style={styles.textoVacio}>No hay platos disponibles en esta categoría para este turno.</Text>
                  </View>
                ) : (
                  prodFiltrados.map((prod) => {
                    const tieneFotoValida = prod.imagen_url && (prod.imagen_url.startsWith('http') || prod.imagen_url.startsWith('data:image'));
                    const puntosPlato = Number(prod.puntos || 0);
                    return (
                      <View key={prod.id} style={{ backgroundColor: TARJETA, borderRadius: 18, overflow: 'hidden', marginBottom: 16, borderWidth: 1, borderColor: '#27272A' }}>
                        <View style={{ height: 185, position: 'relative', backgroundColor: '#111827' }}>
                          <Image source={tieneFotoValida ? { uri: prod.imagen_url } : LOGO} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                          <DegradadoOscuroCard />
                          {prod.categoria ? (
                            <View style={{ position: 'absolute', top: 12, left: 12, backgroundColor: 'rgba(0,0,0,0.75)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: DORADO }}>
                              <Text style={{ color: DORADO, fontSize: 10, fontWeight: '900' }}>{prod.categoria.toUpperCase()}</Text>
                            </View>
                          ) : null}
                          {puntosPlato > 0 && (
                            <View style={{ position: 'absolute', top: 12, right: 12, backgroundColor: DORADO, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 }}>
                              <Text style={{ color: '#000', fontSize: 10, fontWeight: '900' }}>⭐ +{puntosPlato} PTS</Text>
                            </View>
                          )}
                          <View style={{ position: 'absolute', bottom: 10, left: 14, right: 14 }}>
                            <Text style={{ color: '#FFF', fontSize: 19, fontWeight: '900' }} numberOfLines={1}>{prod.nombre}</Text>
                          </View>
                        </View>

                        <View style={{ padding: 14 }}>
                          {prod.descripcion || prod.ingredientes ? (
                            <Text style={{ color: '#9CA3AF', fontSize: 12, lineHeight: 17, marginBottom: 12 }} numberOfLines={2}>{prod.descripcion || prod.ingredientes}</Text>
                          ) : null}
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                            <View>
                              <Text style={{ color: '#6B7280', fontSize: 10, fontWeight: '800' }}>PRECIO</Text>
                              <Text style={{ color: DORADO, fontSize: 21, fontWeight: '900' }}>S/ {Number(prod.precio).toFixed(2)}</Text>
                            </View>
                            <TouchableOpacity onPress={() => agregarAlCarrito(prod, false)} style={{ backgroundColor: ROJO, paddingHorizontal: 18, paddingVertical: 11, borderRadius: 12, borderWidth: 1, borderColor: DORADO }}>
                              <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 13 }}>+ AGREGAR</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      </View>
                    );
                  })
                )}
              </View>
            )}
          </View>
        )}

        {(vista === 'promos' || vista === 'ofertas' || vista === 'novedades') && (
          <View>
            <Text style={[styles.titulo, { fontSize: 20 }]}>
              {vista === 'novedades' ? 'Novedades' : vista === 'promos' ? 'Promociones' : 'Ofertas'}
            </Text>
            {promos.filter(pr => vista === 'novedades' ? pr.tipo === 'novedad' : vista === 'promos' ? (pr.tipo !== 'oferta' && pr.tipo !== 'novedad') : pr.tipo === 'oferta').length === 0 ? (
              <View style={styles.tarjetaVacia}>
                <Text style={styles.textoVacio}>
                  {vista === 'novedades' ? 'Pronto publicaremos novedades aquí.' : vista === 'promos' ? 'Pronto publicaremos promociones aquí.' : 'Pronto publicaremos ofertas aquí.'}
                </Text>
              </View>
            ) : (
              promos
                .filter(pr => vista === 'novedades' ? pr.tipo === 'novedad' : vista === 'promos' ? (pr.tipo !== 'oferta' && pr.tipo !== 'novedad') : pr.tipo === 'oferta')
                .map(pr => (
                  <View key={pr.id} style={[styles.tarjetaPromo, { height: 225, position: 'relative', borderWidth: 1.5, borderColor: BORDE }]}>
                    <Image
                      source={pr.imagen_url && pr.imagen_url.includes('http') ? { uri: pr.imagen_url } : BANNER_COMIDA}
                      style={{ width: '100%', height: '100%' }}
                      resizeMode="cover"
                    />
                    <DegradadoOscuroCard />
                    <View style={[styles.etiquetaPromo, { top: 12, left: 12, paddingHorizontal: 14, paddingVertical: 5, borderRadius: 12 }]}>
                      <Text style={[styles.textoEtiquetaPromo, { fontSize: 11 }]}>
                        {vista === 'novedades' ? 'NOVEDAD' : vista === 'promos' ? 'PROMOCIÓN' : 'OFERTA'}
                      </Text>
                    </View>
                    <View style={{ position: 'absolute', bottom: 14, left: 14, right: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                      <View style={{ flex: 1, paddingRight: 10 }}>
                        <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '900', marginBottom: 3 }} numberOfLines={2}>{pr.titulo}</Text>
                        {vista === 'novedades' ? (
                          <Text style={{ color: '#E5E7EB', fontSize: 12 }} numberOfLines={2}>{pr.descripcion}</Text>
                        ) : (
                          <Text style={{ color: ROJO, fontSize: 22, fontWeight: '900' }}>S/ {Number(pr.precio).toFixed(2)}</Text>
                        )}
                      </View>
                      <TouchableOpacity
                        style={{ backgroundColor: ROJO, paddingVertical: 10, paddingHorizontal: 18, borderRadius: 20 }}
                        onPress={() => setPromoDetalle(pr)}
                      >
                        <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '900' }}>Ver más</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))
            )}
          </View>
        )}
                      {(vista === 'puntos' || vista === 'canjes') && (
          <View>
            <View style={{ borderRadius: 18, padding: 20, alignItems: 'center', marginBottom: 14, borderWidth: 1.5, borderColor: ROJO, backgroundColor: '#9E0611', position: 'relative', overflow: 'hidden' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Text style={{ fontSize: 34, color: DORADO }}>★</Text>
                <View style={{ alignItems: 'center' }}>
                  <Text style={{ color: '#F3F4F6', fontSize: 13, fontWeight: '800' }}>Tus puntos</Text>
                  <Text style={{ color: '#FFFFFF', fontSize: 36, fontWeight: '900', lineHeight: 40 }}>{datosCli.puntos}</Text>
                </View>
              </View>
              <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700', marginTop: 8 }}>¡Sigue acumulando puntos!</Text>
            </View>

            <View style={styles.tarjetaPedido}>
              <Text style={[styles.nombreProducto, { fontSize: 15, marginBottom: 8 }]}>Cómo ganar puntos</Text>
              <Text style={[styles.descripcionPedido, { color: '#E5E7EB', marginBottom: 4 }]}>★ 10 puntos por cada S/ 1 en compras elegibles.</Text>
              <Text style={[styles.descripcionPedido, { color: '#E5E7EB', marginBottom: 12 }]}>★ 100 puntos de bienvenida (una sola vez).</Text>
              <TouchableOpacity style={[styles.boton, { marginTop: 0, paddingVertical: 11 }]} onPress={() => setVerHistorialPts(!verHistorialPts)}>
                <Text style={styles.textoBoton}>{verHistorialPts ? 'Ocultar historial de puntos' : 'Ver historial de puntos'}</Text>
              </TouchableOpacity>
              {verHistorialPts && (
                <View style={{ marginTop: 10, borderTopWidth: 1, borderTopColor: BORDE, paddingTop: 8 }}>
                  {(datosCli.historial || []).length === 0 ? (
                    <Text style={styles.descripcionPedido}>Aún no tienes movimientos registrados.</Text>
                  ) : (
                    (datosCli.historial || []).slice(0, 15).map((h, i) => (
                      <View key={h.id || i} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#1E1E28' }}>
                        <View style={{ flex: 1, paddingRight: 8 }}>
                          <Text style={[styles.descripcionPedido, { color: '#FFF', fontWeight: '700' }]}>{h.descripcion}</Text>
                          {!!h.creado_en && <Text style={{ color: '#6B7280', fontSize: 10 }}>{new Date(h.creado_en).toLocaleString()}</Text>}
                        </View>
                        <Text style={{ color: Number(h.cantidad) >= 0 ? '#22C55E' : ROJO, fontWeight: '900' }}>
                          {Number(h.cantidad) >= 0 ? `+${h.cantidad}` : h.cantidad} pts
                        </Text>
                      </View>
                    ))
                  )}
                </View>
              )}
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 8 }}>
              <Text style={[styles.titulo, { marginVertical: 0 }]}>Canjea tus puntos</Text>
              <Text style={{ color: ROJO, fontSize: 12, fontWeight: '800' }}>{recompensas.length} premios</Text>
            </View>

            {recompensas.length === 0 ? (
              <View style={styles.tarjetaVacia}><Text style={styles.textoVacio}>No hay premios disponibles por ahora.</Text></View>
            ) : (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 }}>
                {recompensas.map(rec => {
                  const req = Number(rec.puntos_requeridos || 0);
                  const alcanza = Number(datosCli.puntos || 0) >= req;
                  const faltan = Math.max(0, req - Number(datosCli.puntos || 0));
                  return (
                    <View key={rec.id} style={{ width: '48%', backgroundColor: TARJETA, borderWidth: 1.5, borderColor: alcanza ? '#16A34A' : BORDE, borderRadius: 16, overflow: 'hidden', marginBottom: 4 }}>
                      <Image source={rec.imagen_url && rec.imagen_url.includes('http') ? { uri: rec.imagen_url } : LOGO} style={{ width: '100%', height: 105, backgroundColor: '#0A0A0E' }} resizeMode="cover" />
                      <View style={{ padding: 10 }}>
                        <Text style={[styles.nombreProducto, { fontSize: 14 }]} numberOfLines={1}>{rec.titulo}</Text>
                        <Text style={{ color: DORADO, fontSize: 13, fontWeight: '900', marginTop: 2 }}>{req} pts</Text>
                        {alcanza ? (
                          <TouchableOpacity style={{ backgroundColor: '#16A34A', paddingVertical: 8, borderRadius: 10, alignItems: 'center', marginTop: 8 }} onPress={() => clienteCanjea(rec)} disabled={cargando}>
                            <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '900' }}>★ Canjear ahora</Text>
                          </TouchableOpacity>
                        ) : (
                          <View style={{ backgroundColor: '#2A0D11', borderWidth: 1, borderColor: ROJO, paddingVertical: 7, paddingHorizontal: 6, borderRadius: 10, alignItems: 'center', marginTop: 8 }}>
                            <Text style={{ color: ROJO, fontSize: 11, fontWeight: '900', textAlign: 'center' }}>Te faltan {faltan} pts</Text>
                          </View>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
                          <Text style={[styles.titulo, { marginTop: 16 }]}>HISTORIAL DE CANJES ({(datosCli.canjes || []).length})</Text>
            {(datosCli.canjes || []).length === 0 ? (
              <View style={styles.tarjetaVacia}><Text style={styles.textoVacio}>Aún no has canjeado ningún premio.</Text></View>
            ) : (
              (datosCli.canjes || []).map(cj => (
                <View key={cj.id} style={styles.tarjetaPedido}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={styles.nombreProducto}>🎁 {cj.recompensas?.titulo || 'Premio canjeado'}</Text>
                    <Text style={{ color: ROJO, fontWeight: '900', fontSize: 13 }}>-{cj.puntos_usados} pts</Text>
                  </View>
                  <Text style={styles.descripcionPedido}>
                    {new Date(cj.creado_en).toLocaleString()} • Estado: {cj.estado || 'Solicitado'}
                  </Text>
                </View>
              ))
            )}
          </View>
        )}

        {vista === 'carrito' && (
          <View>
            <Text style={[styles.titulo, { fontSize: 19 }]}>Carrito</Text>
            {carrito.length === 0 ? (
              <View style={styles.tarjetaVacia}>
                <Text style={styles.textoVacio}>Tu carrito está vacío. Agrega platos desde el Menú.</Text>
                <TouchableOpacity style={[styles.boton, { marginTop: 14 }]} onPress={() => setVista('menu')}>
                  <Text style={styles.textoBoton}>Ir al Menú</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View>
                {carrito.map((item, idx) => (
                  <View key={`${item.id}-${idx}`} style={[styles.producto, { padding: 12 }]}>
                    <Image
                      source={item.imagen_url && item.imagen_url.includes('http') ? { uri: item.imagen_url } : LOGO}
                      style={{ width: 66, height: 66, borderRadius: 12, backgroundColor: '#1F1F28' }}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.nombreProducto}>{item.nombre}</Text>
                      <Text style={[styles.precioProducto, { color: '#D1D5DB', marginBottom: 6 }]}>S/ {(Number(item.precio) * item.cantidad).toFixed(2)}</Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        <TouchableOpacity style={{ width: 26, height: 26, borderRadius: 6, backgroundColor: '#22222C', alignItems: 'center', justifyContent: 'center' }} onPress={() => cambiarCantidad(idx, -1)}>
                          <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 15 }}>-</Text>
                        </TouchableOpacity>
                        <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 14 }}>{item.cantidad}</Text>
                        <TouchableOpacity style={{ width: 26, height: 26, borderRadius: 6, backgroundColor: '#22222C', alignItems: 'center', justifyContent: 'center' }} onPress={() => cambiarCantidad(idx, 1)}>
                          <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 15 }}>+</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                    <TouchableOpacity onPress={() => eliminarDelCarrito(idx)} style={{ padding: 8 }}>
                      <Text style={{ fontSize: 18, color: ROJO }}>🗑️</Text>
                    </TouchableOpacity>
                  </View>
                ))}

                <Text style={styles.titulo}>Entrega y ubicación</Text>
                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
                  {['DELIVERY', 'RECOJO EN LOCAL'].map(tipo => (
                    <TouchableOpacity
                      key={tipo}
                      style={[styles.opcionEntrega, tipoEntrega === tipo && styles.opcionEntregaActiva, { flex: 1, alignItems: 'center' }]}
                      onPress={() => setTipoEntrega(tipo)}
                    >
                      <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 12 }}>{tipo}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                                      {tipoEntrega === 'DELIVERY' && (
                  <View style={styles.tarjetaPedido}>
                    <TouchableOpacity style={[styles.boton, { backgroundColor: '#16A34A', marginBottom: 10, paddingVertical: 11 }]} onPress={obtenerUbicacionCliente}>
                      <Text style={styles.textoBoton}>📍 USAR MI UBICACIÓN ACTUAL (GPS)</Text>
                    </TouchableOpacity>
                    <TextInput style={styles.campo} placeholder="Distrito (ej. San Borja, Surquillo...)" placeholderTextColor="#6B7280" value={distrito} onChangeText={setDistrito} />
                    <TextInput style={styles.campo} placeholder="Dirección exacta o referencia" placeholderTextColor="#6B7280" value={direccion} onChangeText={setDireccion} />
                    <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
                      <TouchableOpacity
                        style={[styles.boton, { flex: 1, backgroundColor: '#7C3AED', marginTop: 0, paddingVertical: 10 }]}
                        disabled={calculandoRuta}
                        onPress={calcularRutaDireccionManual}
                      >
                        <Text style={[styles.textoBoton, { fontSize: 11 }]}>
                          {calculandoRuta ? 'CALCULANDO...' : '📏 CALCULAR KM / COSTO'}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.boton, { flex: 1, backgroundColor: '#0284C7', marginTop: 0, paddingVertical: 10 }]}
                        onPress={() => {
                          const q = encodeURIComponent(`${direccion.trim()} ${distrito.trim()}`.trim());
                          const mapsHost = 'https://google.com';
                          Linking.openURL(`${mapsHost}/search/?api=1&query=${q}`);
                        }}
                      >
                        <Text style={[styles.textoBoton, { fontSize: 11 }]}>🗺️ VER EN MAPS</Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={{ color: DORADO, fontWeight: '800', fontSize: 12 }}>
                      Costo delivery: S/ {costoDelivery.toFixed(2)} {gpsCliente ? `(${distanciaKm.toFixed(1)} km)` : '(Tarifa base)'}
                    </Text>
                  </View>
                )}

                <Text style={styles.titulo}>Método de pago</Text>
                <View style={styles.tarjetaPedido}>
                                  {[
                { id: 'Yape', bg: '#742284', tag: 'Yape', label: 'Yape' },
                { id: 'Plin', bg: '#00D2E3', tag: 'Plin', label: 'Plin' },
                { id: 'Efectivo', bg: '#D97706', tag: '💵', label: 'Efectivo' },
                { id: 'Yape + Efectivo', bg: '#742284', tag: 'Y+💵', label: 'Yape + Efectivo' }
              ].map(mp => {
                    const sel = metodoPago === mp.id;
                    return (
                      <TouchableOpacity
                        key={mp.id}
                        style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#22222C', gap: 12 }}
                        onPress={() => { setMetodoPago(mp.id); if (mp.id === 'Efectivo') { setPropina(0); setPropinaTexto(''); } }}
                      >
                        <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: sel ? ROJO : '#6B7280', alignItems: 'center', justifyContent: 'center' }}>
                          {sel && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: ROJO }} />}
                        </View>
                        <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: mp.bg, alignItems: 'center', justifyContent: 'center' }}>
                          <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '900' }}>{mp.tag}</Text>
                        </View>
                        <Text style={{ color: '#FFF', fontSize: 15, fontWeight: '800' }}>{mp.label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                {tipoEntrega === 'DELIVERY' && (metodoPago === 'Yape' || metodoPago === 'Plin') && (
                  <View style={{ width: '100%', backgroundColor: '#0B0B10', borderWidth: 1, borderColor: DORADO, borderRadius: 12, padding: 10, marginTop: 10 }}>
                    <Text style={{ color: DORADO, fontSize: 11, fontWeight: '900', marginBottom: 6 }}>🎁 ¿DESEAS DEJAR PROPINA AL REPARTIDOR? (100% PARA ÉL)</Text>
                                    <View style={{ flexDirection: 'row', gap: 6, marginBottom: 6 }}>
                  {[0, 2, 5, 10].map(val => (
                    <TouchableOpacity key={val} onPress={() => { setPropina(val); setPropinaTexto(val > 0 ? String(val) : ''); }} style={{ flex: 1, paddingVertical: 7, borderRadius: 8, alignItems: 'center', backgroundColor: Number(propina) === val ? ROJO : TARJETA, borderWidth: 1, borderColor: Number(propina) === val ? DORADO : BORDE }}>
                      <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '900' }}>{val === 0 ? 'No' : `S/ ${val}`}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <TextInput
                  style={[styles.campo, { marginBottom: 0, paddingVertical: 6, fontSize: 12 }]}
                  placeholder="Otro monto de propina en S/ (ej. 1.50)"
                  placeholderTextColor="#6B7280"
                  keyboardType="decimal-pad"
                  value={propinaTexto}
                  onChangeText={v => {
                    const limpio = String(v).replace(',', '.').replace(/[^0-9.]/g, '');
                    const partes = limpio.split('.');
                    const formateado = partes.length > 2 ? `${partes[0]}.${partes.slice(1).join('')}` : limpio;
                    setPropinaTexto(formateado);
                    setPropina(Math.max(0, Number(formateado) || 0));
                  }}
                />

                  </View>
                )}

                  {(metodoPago === 'Yape' || metodoPago === 'Plin' || metodoPago === 'Yape + Efectivo') && (
                    <View style={{ marginTop: 10, alignItems: 'center', width: '100%' }}>
                      <Text style={{ color: DORADO, fontWeight: '800', fontSize: 12, marginBottom: 4 }}>Titular: {cfgPagos.titularLimpio || 'Club Sazón'}</Text>
                      {!!(metodoPago === 'Yape' ? cfgPagos.qr_yape : cfgPagos.qr_plin) && (
                        <Image source={{ uri: metodoPago === 'Yape' ? cfgPagos.qr_yape : cfgPagos.qr_plin }} style={{ width: 150, height: 150, borderRadius: 10, marginVertical: 6 }} />
                      )}
                                    <TouchableOpacity
                style={[styles.boton, { backgroundColor: comprobanteUrl ? (alertaVerifPago ? '#991B1B' : '#16A34A') : '#742284', width: '100%' }]}
                onPress={() => {
                  if (typeof document !== 'undefined') {
                    const input = document.createElement('input');
                    input.type = 'file';
                    input.accept = 'image/*';
                    input.onchange = async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setSubiendoComp(true);
                                            try {
                        const urlFinal = await new Promise((res) => {
                          const r = new FileReader();
                          r.onload = () => res(r.result);
                          r.readAsDataURL(file);
                        });
                        if (urlFinal) {
                          setComprobanteUrl(urlFinal);
                          const chk = await verificarCapturaMonto(urlFinal, totalFinal, 'pago');
                          setAlertaVerifPago(chk || '');
                          mostrarAviso(chk ? '⚠️ Revisa el monto' : 'Comprobante listo', chk || 'Captura verificada y adjuntada.');
                        }
                      } catch (err) {
                        mostrarAviso('Error', err.message);
                      } finally {
                        setSubiendoComp(false);
                                            }
                    };
                    input.click();
                  }
                }}
              >
                <Text style={styles.textoBoton}>
                  {subiendoComp
                    ? 'SUBIENDO CAPTURA...'
                    : comprobanteUrl
                    ? '🔄 CAMBIAR CAPTURA DE PAGO'
                    : `📎 ADJUNTAR CAPTURA (${metodoPago})`}
                </Text>
              </TouchableOpacity>

              {comprobanteUrl ? (
                <View style={{ width: '100%', marginTop: 8, padding: 8, borderRadius: 10, backgroundColor: alertaVerifPago ? '#450A0A' : '#052E16', borderWidth: 1, borderColor: alertaVerifPago ? ROJO : '#16A34A' }}>
                  <Text style={{ color: alertaVerifPago ? '#FCA5A5' : '#4ADE80', fontSize: 11, fontWeight: '900', textAlign: 'center' }}>
                    {alertaVerifPago ? `🚨 ${alertaVerifPago}` : '✅ CAPTURA ADJUNTADA CORRECTAMENTE'}
                  </Text>
                </View>
              ) : null}

                              {propinaAplicada > 0 && (
                  <View style={{ width: '100%', marginTop: 8 }}>
                    <Text style={{ color: '#9CA3AF', fontSize: 10, textAlign: 'center', marginBottom: 4 }}>
                      Si pagaste el pedido y la propina en una sola captura, no hace falta subir otra.
                    </Text>
                    <TouchableOpacity
                      style={[styles.boton, { backgroundColor: comprobantePropinaUrl ? '#16A34A' : '#78350F', borderWidth: 1, borderColor: DORADO, width: '100%', paddingVertical: 10 }]}
                      disabled={subiendoCompPropina}
                      onPress={async () => {
                        setSubiendoCompPropina(true);
                        try {
                          const url = await subirImagenGaleria();
                          if (url) {
                            setComprobantePropinaUrl(url);
                            const chk = await verificarCapturaMonto(url, propinaAplicada, 'propina');
                            if (chk) setAlertaVerifPago(prev => `${prev ? `${prev} | ` : ''}${chk}`);
                            mostrarAviso('Captura de propina lista', chk || 'Captura de propina adjuntada.');
                          }
                        } catch (e) { mostrarAviso('Error', e.message); } finally { setSubiendoCompPropina(false); }
                      }}
                    >
                      <Text style={styles.textoBoton}>
                        {subiendoCompPropina ? 'SUBIENDO PROPINA...' : comprobantePropinaUrl ? '🎁 CAPTURA DE PROPINA ADJUNTADA ✓' : `🎁 ADJUNTAR CAPTURA DE PROPINA (S/ ${propinaAplicada.toFixed(2)})`}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
                  </View>
                  )}
                </View>
                <TextInput style={styles.campo} placeholder="Notas adicionales (sin ají, cubiertos, etc.)" placeholderTextColor="#6B7280" value={notas} onChangeText={setNotas} />

                <View style={styles.tarjetaPedido}>
                  {tipoEntrega === 'DELIVERY' && (
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                      <Text style={styles.descripcionPedido}>Subtotal + Delivery</Text>
                      <Text style={{ color: '#9CA3AF', fontWeight: '700' }}>S/ {subtotal.toFixed(2)} + S/ {costoDelivery.toFixed(2)}</Text>
                    </View>
                  )}
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <Text style={{ color: '#FFF', fontSize: 18, fontWeight: '900' }}>Total</Text>
                    <Text style={{ color: ROJO, fontSize: 22, fontWeight: '900' }}>S/ {totalFinal.toFixed(2)}</Text>
                  </View>
                  <TouchableOpacity
                    style={[styles.boton, { marginTop: 0 }, estadoLocalActual.cerrado && { backgroundColor: '#374151' }]}
                    onPress={enviarPedido}
                    disabled={cargando}
                  >
                    <Text style={styles.textoBoton}>
                      {estadoLocalActual.cerrado
                        ? `🔴 LOCAL CERRADO (ABRE ${cfgPagos.hora_apertura || '12:00'})`
                        : cargando ? 'Enviando pedido...' : 'Realizar pedido'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        )}

        {vista === 'pedidos' && (() => {
          const listaTodos = datosCli.pedidos || [];
          const listaComp = listaTodos.filter(p => p.estado === 'Completado');
          const listaCanc = listaTodos.filter(p => p.estado === 'Cancelado');
          const listaFiltrada = filtroPedCli === 'Activos'
            ? pedidosActivos
            : filtroPedCli === 'Completados'
              ? listaComp
              : filtroPedCli === 'Cancelados'
                ? listaCanc
                : listaTodos;

          return (
            <View>
              <Text style={styles.titulo}>MIS PEDIDOS ({listaTodos.length})</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.listaCategorias}>
                {[
                  { id: 'Activos', label: `Activos (${pedidosActivos.length})` },
                  { id: 'Completados', label: `Completados (${listaComp.length})` },
                  { id: 'Cancelados', label: `Cancelados (${listaCanc.length})` },
                  { id: 'Todos', label: `Todos (${listaTodos.length})` }
                ].map(f => (
                  <TouchableOpacity
                    key={f.id}
                    style={[styles.categoria, filtroPedCli === f.id && styles.categoriaActiva]}
                    onPress={() => setFiltroPedCli(f.id)}
                  >
                    <Text style={styles.textoCategoria}>{f.label}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {listaFiltrada.length === 0 ? (
                <View style={styles.tarjetaVacia}><Text style={styles.textoVacio}>No hay pedidos en esta sección.</Text></View>
              ) : (
                                listaFiltrada.map(p => {
                                    const esDel = p.tipo_entrega === 'DELIVERY';
                  const estRaw = String(p.estado || 'Pendiente').trim();
                  const estLow = estRaw.toLowerCase();
                  const riderLow = String(p.estado_rider || '').trim().toLowerCase();

                  let etiquetaEstado = '⏳ Pendiente';
                  let detallePaso = '1/6 • Esperando que el local acepte tu pedido';
                  let pasoActual = 1;

                  if (estLow === 'cancelado') {
                    etiquetaEstado = '❌ Pedido cancelado';
                    detallePaso = 'Este pedido fue cancelado';
                    pasoActual = 0;
                  } else if (estLow === 'completado') {
                    etiquetaEstado = '✅ Pedido entregado';
                    detallePaso = p.recibido_cliente ? '★ Puntos acreditados en tu cuenta' : 'Entregado';
                    pasoActual = 6;
                  } else if (riderLow.includes('puerta') || estLow.includes('puerta') || riderLow.includes('lleg')) {
                    etiquetaEstado = '🔔 Tu pedido está en la puerta';
                    detallePaso = '6/6 • Sal a recibirlo y pulsa "Pedido recibido"';
                    pasoActual = 6;
                  } else if (riderLow.includes('camino') || estLow.includes('camino')) {
                    etiquetaEstado = '🚀 En camino';
                    detallePaso = `5/6 • ${p.rider_nombre || 'El repartidor'} recogió tu pedido y va hacia ti`;
                    pasoActual = 5;
                  } else if (estLow.includes('listo')) {
                    etiquetaEstado = esDel ? '🛵 Listo por recoger' : '🛍️ Listo para recoger en local';
                    detallePaso = esDel ? '4/6 • Esperando que el repartidor recoja tu pedido' : '4/4 • ¡Ya puedes recoger tu pedido en el local!';
                    pasoActual = 4;
                  } else if (estLow.includes('preparaci')) {
                    etiquetaEstado = '🍳 Tu pedido en preparación';
                    detallePaso = '3/6 • Estamos preparando tu pedido en cocina';
                    pasoActual = 3;
                  } else if (estLow.includes('aceptado') || estLow.includes('proceso')) {
                    etiquetaEstado = '✅ Pedido aceptado';
                    detallePaso = '2/6 • El local aceptó tu pedido';
                    pasoActual = 2;
                  }

                  const puedeConfirmarRecepcion = !p.recibido_cliente && estLow !== 'cancelado' && (
                    riderLow.includes('puerta') ||
                    estLow.includes('puerta') ||
                    riderLow.includes('camino') ||
                    estLow.includes('camino') ||
                    (!esDel && estLow.includes('listo'))
                  );
                

                  const puntosEstimados = Math.floor(Number(p.subtotal || p.total || 0) * 10);

                  return (
                    <View
                      key={p.id}
                      style={[
                        styles.tarjetaPedido,
                        p.estado === 'Completado' && { borderColor: '#16A34A' },
                        p.estado === 'Cancelado' && { borderColor: '#991B1B' },
                        (p.estado_rider === 'En la puerta' || p.estado === 'En camino') && !p.recibido_cliente && { borderColor: DORADO, borderWidth: 2 }
                      ]}
                    >
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <Text style={styles.nombreProducto}>{p.numero_pedido}</Text>
                        <View style={[
                          styles.estadoPedido,
                          p.estado === 'Completado' && { backgroundColor: '#14532D', borderColor: '#22C55E' },
                          p.estado === 'Cancelado' && { backgroundColor: '#450A0A', borderColor: '#EF4444' },
                          p.estado !== 'Completado' && p.estado !== 'Cancelado' && { backgroundColor: '#1E1B0B', borderColor: DORADO }
                        ]}>
                          <Text style={[styles.textoEstado, p.estado !== 'Completado' && p.estado !== 'Cancelado' && { color: DORADO }]}>
                            {etiquetaEstado}
                          </Text>
                        </View>
                      </View>

                      {p.estado !== 'Cancelado' && (
                        <View style={{ backgroundColor: '#0B0C10', borderRadius: 10, padding: 10, marginBottom: 8, borderWidth: 1, borderColor: BORDE }}>
                          <Text style={{ color: DORADO, fontSize: 12, fontWeight: '900', marginBottom: 6 }}>{detallePaso}</Text>
                          <View style={{ flexDirection: 'row', gap: 4 }}>
                            {new Array(1, 2, 3, 4, 5, 6).map(n => (
                              <View
                                key={n}
                                style={{
                                  flex: 1,
                                  height: 6,
                                  borderRadius: 3,
                                  backgroundColor: n <= pasoActual ? (pasoActual === 6 ? '#22C55E' : DORADO) : '#262633'
                                }}
                              />
                            ))}
                          </View>
                        </View>
                      )}

                      <Text style={styles.descripcionPedido}>{new Date(p.creado_en).toLocaleString()}</Text>
                      {(p.pedido_detalles || []).map(d => (
                        <Text key={d.id} style={styles.descripcionPedido}>• {d.cantidad}x {d.nombre_producto}</Text>
                      ))}
                      {!!p.rider_nombre && (
                        <Text style={[styles.descripcionPedido, { color: '#93C5FD', fontWeight: '800', marginTop: 4 }]}>
                          🛵 Rider: {p.rider_nombre} • {p.estado_rider || p.estado}
                        </Text>
                      )}
                      <Text style={styles.totalPedidoTexto}>Total: S/ {Number(p.total).toFixed(2)} ({p.metodo_pago})</Text>
                        {p.estado !== 'Completado' && p.estado !== 'Cancelado' && (p.rider_nombre || p.tipo_entrega === 'DELIVERY') && (() => {
              const noLeidosCli = !chatPedidoCli
                ? msgsChatCli.filter((m) => String(m.emisor || '').toLowerCase() !== 'cliente' && new Date(m.creado_en || 0).getTime() > leidoChatCliTs).length
                : 0;
              return (
                <TouchableOpacity
                  onPress={() => { setLeidoChatCliTs(Date.now()); setMsgsChatCli([]); setChatPedidoCli(p); }}
                  style={{
                    backgroundColor: '#1E293B',
                    borderWidth: 1.5,
                    borderColor: noLeidosCli > 0 ? '#EF4444' : DORADO,
                    borderRadius: 12,
                    paddingVertical: 11,
                    paddingHorizontal: 14,
                    marginTop: 10,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8
                  }}
                >
                  <Text style={{ fontSize: 16 }}>💬</Text>
                  <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 13 }}>
                    Chat con el repartidor {p.rider_nombre ? `(${p.rider_nombre})` : ''}
                  </Text>
                  {noLeidosCli > 0 && (
                    <View style={{ backgroundColor: '#EF4444', minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '900' }}>{noLeidosCli}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })()}

                      {p.recibido_cliente && (
                        <View style={{ backgroundColor: '#0E2417', borderWidth: 1, borderColor: '#16A34A', borderRadius: 10, padding: 8, marginTop: 8 }}>
                          <Text style={{ color: '#86EFAC', fontWeight: '900', fontSize: 12, textAlign: 'center' }}>
                            ★ Pedido recibido • +{puntosEstimados} puntos acreditados
                          </Text>
                        </View>
                      )}

                      {puedeConfirmarRecepcion && (
                        <TouchableOpacity
                          style={[styles.boton, { backgroundColor: '#16A34A', marginTop: 10 }]}
                          onPress={() => clienteConfirmaRecepcion(p)}
                          disabled={cargando}
                        >
                          <Text style={styles.textoBoton}>✅ PEDIDO RECIBIDO (+{puntosEstimados} PTS)</Text>
                        </TouchableOpacity>
                      )}

                      {(p.estado === 'Completado' || p.estado === 'Cancelado') && (p.pedido_detalles || []).length > 0 && (
                        <TouchableOpacity
                          style={[styles.boton, { backgroundColor: '#1E293B', marginTop: 8 }]}
                          onPress={() => {
                            const itemsReorden = (p.pedido_detalles || []).map(d => ({
                              id: d.producto_id || d.id,
                              nombre: d.nombre_producto,
                              precio: Number(d.precio_unitario || 0),
                              cantidad: Number(d.cantidad || 1),
                              es_promo: !d.producto_id,
                              imagen_url: ''
                            }));
                            setCarrito(itemsReorden);
                            setVista('carrito');
                            mostrarAviso('Pedido cargado', 'Los productos de este pedido se añadieron a tu carrito.');
                          }}
                        >
                          <Text style={styles.textoBoton}>🔄 VOLVER A PEDIR</Text>
                                              </TouchableOpacity>
                      )}
                    </View>
                  );
                })
              )}
            </View>
          );
        })()}
        
                                    {vista === 'notificaciones' && (
          <View>
            <Text style={styles.titulo}>NOTIFICACIONES</Text>
            {(datosCli.pedidos || []).length === 0 ? (
              <View style={styles.tarjetaVacia}><Text style={styles.textoVacio}>No tienes notificaciones recientes.</Text></View>
            ) : (
              (datosCli.pedidos || []).slice(0, 10).map(p => (
                <TouchableOpacity key={p.id} style={styles.tarjetaPedido} onPress={() => setVista('pedidos')}>
                  <Text style={styles.nombreProducto}>Pedido {p.numero_pedido}</Text>
                  <Text style={[styles.descripcionPedido, { color: DORADO, fontWeight: '800', marginTop: 4 }]}>
                    Estado: {p.estado_rider === 'En la puerta' ? '🛵 Repartidor en la puerta' : p.estado}
                  </Text>
                </TouchableOpacity>
              ))
            )}
          </View>
        )}

        {vista === 'mas' && (
          <View>
            <Text style={styles.titulo}>MÁS OPCIONES</Text>
            <View style={styles.cuadricula3}>
              {[
                { id: 'novedades', tipo: 'novedades', titulo: 'Novedades' },
                { id: 'cuenta', tipo: 'cuenta', titulo: 'Mi cuenta' },
                { id: 'canjes', tipo: 'canjes', titulo: 'Canjes' },
                { id: 'ofertas', tipo: 'ofertas', titulo: 'Ofertas' },
                { id: 'carrito', tipo: 'carrito', titulo: `Carrito (${cantTotalCarrito})` },
                { id: 'salir', tipo: 'salir', titulo: 'Cerrar sesión' }
              ].map(op => (
                <TouchableOpacity
                  key={op.id}
                  style={styles.itemCuadricula}
                  onPress={() => {
                    if (op.id === 'salir') return cerrarSesion();
                    setVista(op.id);
                  }}
                >
                  <View style={styles.iconoCuadriculaBox}>
                    <IconoRojo tipo={op.tipo} />
                  </View>
                  <Text style={styles.textoCuadricula}>{op.titulo}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {vista === 'cuenta' && (
          <View>
            <Text style={styles.titulo}>MI CUENTA</Text>
            <View style={[styles.tarjetaPedido, { alignItems: 'center' }]}>
              <TouchableOpacity style={[styles.avatarClienteBox, { width: 84, height: 84, borderRadius: 42, marginBottom: 10 }]} onPress={cambiarFotoPerfil}>
                {fotoPerfil ? (
                  <Image source={{ uri: fotoPerfil }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                ) : (
                  <SiluetaBlanca size={46} />
                )}
              </TouchableOpacity>
              <TouchableOpacity onPress={cambiarFotoPerfil} style={{ marginBottom: 10 }}>
                <Text style={{ color: DORADO, fontWeight: '800' }}>📷 Cambiar foto de perfil</Text>
              </TouchableOpacity>
              <Text style={[styles.nombreProducto, { color: DORADO, fontSize: 18 }]}>{usuario.nombre_completo}</Text>
              <Text style={styles.descripcionPedido}>Teléfono: {usuario.telefono}</Text>
              <Text style={[styles.precioProducto, { color: DORADO, marginTop: 8 }]}>Saldo actual: {datosCli.puntos} puntos</Text>
            </View>
            <TouchableOpacity
              style={[styles.boton, { backgroundColor: '#16A34A', marginBottom: 8 }]}
              onPress={async () => {
                const ok = await pedirPermisoPushWeb({ ...usuario, rol: rol || 'cliente' });
                mostrarAviso(
                  ok ? '🔔 Notificaciones activadas' : 'Permiso pendiente',
                  ok
                    ? 'Recibirás alertas en tu teléfono incluso con la pantalla apagada.'
                    : 'Permite las notificaciones en la barra de tu navegador o ajustes de la app.'
                );
              }}
            >
              <Text style={styles.textoBoton}>🔔 ACTIVAR NOTIFICACIONES PUSH</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.boton, { backgroundColor: '#252530' }]} onPress={cerrarSesion}>
              <Text style={styles.textoBoton}>Cerrar sesión</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
      <BarraInferiorCliente vistaActual={vista} cambiarVista={setVista} />
                <Modal visible={Boolean(chatPedidoCli)} animationType="slide" transparent onRequestClose={() => setChatPedidoCli(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.82)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: '#12151C', borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1.5, borderColor: DORADO, height: '78%', padding: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#262C3A' }}>
              <View>
                <Text style={{ color: DORADO, fontSize: 16, fontWeight: '900' }}>
                  🛵 Chat con {chatPedidoCli?.rider_nombre || 'tu repartidor'}
                </Text>
                <Text style={{ color: '#9CA3AF', fontSize: 11 }}>
                  Pedido #{chatPedidoCli?.numero_pedido}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setChatPedidoCli(null)}
                style={{ backgroundColor: '#1E293B', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: '#334155' }}
              >
                <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 12 }}>✕ Cerrar</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={{ flex: 1, marginVertical: 12 }} contentContainerStyle={{ gap: 8, paddingBottom: 10 }}>
              {msgsChatCli.length === 0 ? (
                <Text style={{ color: '#9CA3AF', fontSize: 12, textAlign: 'center', marginTop: 30 }}>
                  Aún no hay mensajes. Escribe al repartidor si necesitas darle alguna indicación.
                </Text>
              ) : (
                msgsChatCli.map((m, idx) => {
                  const esCliente = String(m.emisor || '').toLowerCase() === 'cliente';
                  return (
                    <View
                      key={m.id || idx}
                      style={{
                        alignSelf: esCliente ? 'flex-end' : 'flex-start',
                        backgroundColor: esCliente ? '#166534' : '#1E293B',
                        borderWidth: 1,
                        borderColor: esCliente ? '#22C55E' : '#334155',
                        borderRadius: 14,
                        paddingHorizontal: 14,
                        paddingVertical: 9,
                        maxWidth: '82%'
                      }}
                    >
                      {!esCliente && (
                        <Text style={{ color: DORADO, fontSize: 10, fontWeight: '900', marginBottom: 2 }}>
                          🛵 Repartidor
                        </Text>
                      )}
                      <Text style={{ color: '#FFFFFF', fontSize: 14 }}>{m.texto}</Text>
                      {m.creado_en && (
                        <Text style={{ color: '#9CA3AF', fontSize: 9, textAlign: 'right', marginTop: 4 }}>
                          {new Date(m.creado_en).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </Text>
                      )}
                    </View>
                  );
                })
              )}
            </ScrollView>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginBottom: 10 }}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {['Ya bajo', 'Estoy en la puerta', 'Toca el timbre', 'Muchas gracias'].map((rap) => (
                  <TouchableOpacity
                    key={rap}
                    onPress={() => enviarMsgCli(rap)}
                    style={{ backgroundColor: '#1E293B', borderWidth: 1, borderColor: '#22C55E', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16 }}
                  >
                    <Text style={{ color: '#A7F3D0', fontSize: 11, fontWeight: '800' }}>{rap}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <TextInput
                value={txtChatCli}
                onChangeText={setTxtChatCli}
                placeholder="Escribe un mensaje al repartidor..."
                placeholderTextColor="#6B7280"
                style={{ flex: 1, backgroundColor: '#181C24', color: '#FFFFFF', borderWidth: 1, borderColor: '#334155', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14 }}
              />
              <TouchableOpacity
                onPress={() => enviarMsgCli()}
                style={{ backgroundColor: DORADO, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 14 }}
              >
                <Text style={{ color: '#000000', fontWeight: '900', fontSize: 13 }}>Enviar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
              }
