import { useState, useEffect, useRef } from 'react';
import { MessageSquare, X, Send, Sparkles, User, ChevronDown, Check } from 'lucide-react';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export default function App() {
  // FAQ toggles
  const [openFaq, setOpenFaq] = useState<Record<number, boolean>>({});

  // Carousel current card index
  const [currentCarouselIdx, setCurrentCarouselIdx] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const totalCards = 6;

  // Stats Counters
  const [hasAnimatedStats, setHasAnimatedStats] = useState(false);
  const [statDeliveries, setStatDeliveries] = useState(0);
  const [statWeeks, setStatWeeks] = useState(0);
  const statsSectionRef = useRef<HTMLDivElement>(null);

  // Sticky CTA state
  const [isStickyVisible, setIsStickyVisible] = useState(false);
  const heroRef = useRef<HTMLElement>(null);

  // Chatbot states
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: '¡Hola! Soy el asistente inteligente de Ruta Pro Elite. 🚚 ¿Tienes alguna pregunta sobre el GPS en vivo, el fiado sin papelitos, la caja cuadrada o cómo funciona nuestro sistema offline-first? Pregúntame lo que quieras.'
    }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isLoadingChat, setIsLoadingChat] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // 1. Reveal Animations & Scroll Observers
  useEffect(() => {
    // Scroll reveal observer
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('visible');
            revealObserver.unobserve(e.target);
          }
        });
      },
      { threshold: 0.1 }
    );

    document.querySelectorAll('.reveal').forEach((el) => {
      revealObserver.observe(el);
    });

    // Sticky CTA observer values
    const stickyObserver = new IntersectionObserver(
      (entries) => {
        setIsStickyVisible(!entries[0].isIntersecting);
      },
      { rootMargin: '-60px 0px 0px 0px', threshold: 0 }
    );

    if (heroRef.current) {
      stickyObserver.observe(heroRef.current);
    }

    // Stats counter animation observer
    const statsObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !hasAnimatedStats) {
          setHasAnimatedStats(true);
          statsObserver.unobserve(entries[0].target);

          // Animate Delivery Stat to 62
          let start1 = 0;
          const duration1 = 1400;
          const startTime1 = performance.now();

          const tick = (now: number) => {
            const elapsed = now - startTime1;
            const progress = Math.min(elapsed / duration1, 1);
            const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic

            setStatDeliveries(Math.round(62 * eased));
            setStatWeeks(Math.round(6 * eased));

            if (progress < 1) {
              requestAnimationFrame(tick);
            }
          };

          requestAnimationFrame(tick);
        }
      },
      { threshold: 0.3 }
    );

    if (statsSectionRef.current) {
      statsObserver.observe(statsSectionRef.current);
    }

    return () => {
      revealObserver.disconnect();
      stickyObserver.disconnect();
      statsObserver.disconnect();
    };
  }, [hasAnimatedStats]);

  // 2. Carousel Autoscroll
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentCarouselIdx((prev) => {
        const next = (prev + 1) % totalCards;
        scrollToCard(next);
        return next;
      });
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const scrollToCard = (idx: number) => {
    const track = trackRef.current;
    if (track) {
      const cards = track.querySelectorAll('.proof-card');
      const targetCard = cards[idx] as HTMLElement;
      if (targetCard) {
        track.scrollTo({ left: targetCard.offsetLeft - track.offsetLeft, behavior: 'smooth' });
      }
    }
  };

  const handleCarouselScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    const cards = track.querySelectorAll('.proof-card');
    if (cards.length > 0) {
      const cardWidth = (cards[0] as HTMLElement).getBoundingClientRect().width + 12;
      const idx = Math.round(track.scrollLeft / cardWidth);
      if (idx !== currentCarouselIdx && idx < totalCards) {
        setCurrentCarouselIdx(idx);
      }
    }
  };

  const goToCarouselIndex = (idx: number) => {
    setCurrentCarouselIdx(idx);
    scrollToCard(idx);
  };

  // 3. Chatbot send message
  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || chatInput).trim();
    if (!text) return;

    if (!textToSend) {
      setChatInput('');
    }

    const updatedMessages = [...messages, { role: 'user' as const, content: text }];
    setMessages(updatedMessages);
    setIsLoadingChat(true);

    // Scroll to bottom
    setTimeout(() => {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 50);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ messages: updatedMessages }),
      });

      if (!res.ok) {
        throw new Error('API request failed');
      }

      const data = await res.json();
      setMessages((prev) => [...prev, { role: 'assistant', content: data.reply }]);
    } catch (err) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Lo siento, en este momento tengo un problema de conexión. 🔌 Por favor, si necesitas agendar tu demo inmediata, da clic en el botón de WhatsApp oficial: +52 384 102 9017 y con gusto te atenderemos con tus números reales.'
        }
      ]);
    } finally {
      setIsLoadingChat(false);
      // Wait for rendering then scroll to bottom
      setTimeout(() => {
        chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 50);
    }
  };

  // Toggle single FAQ accordion item
  const toggleFaq = (idx: number) => {
    setOpenFaq((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  };

  // Pre-load suggestions
  const suggestions = [
    '¿Cómo funciona sin internet?',
    '¿Qué negocios lo usan?',
    '¿Cuánto cuesta?',
    '¿Cómo agendo la demo de 15 min?'
  ];

  return (
    <>
      {/* Aurora Background */}
      <div className="aurora" aria-hidden="true">
        <div className="aurora-blob"></div>
        <div className="aurora-blob"></div>
        <div className="aurora-blob"></div>
      </div>

      {/* Topstrip indicator */}
      <div className="topstrip">
        <span className="live"></span>
        Plazas disponibles esta semana · Demo gratis 15 min
      </div>

      {/* HERO SECTION */}
      <section className="hero" ref={heroRef}>
        <div className="hero-badge">
          <span className="cx-chip">ConnectX</span>
          Tecnología para PyMEs
        </div>

        <h1 className="hero-h1">
          <span className="l1">Hay dueños que ya lo ven todo</span>
          <span className="l2">Tu negocio de reparto</span>
          <span className="l3">bajo control total</span>
        </h1>

        <p className="hero-sub">
          <strong>Imagina abrir tu celular y ver</strong> dónde está cada repartidor,
          cuánto llevan cobrado y quién te debe — en este momento.
          Eso no es el futuro. <strong>Es lo que cientos de dueños ya hacen cada mañana.</strong>
        </p>

        {/* Dynamic statistics section */}
        <div className="hero-stats" ref={statsSectionRef}>
          <div className="hstat hud">
            <span className="hud-c tl"></span>
            <span className="hud-c tr"></span>
            <span className="hud-c bl"></span>
            <span className="hud-c br"></span>
            <div className="num">+{statDeliveries}%</div>
            <div className="lab">Más entregas</div>
          </div>
          <div className="hstat hud">
            <span className="hud-c tl"></span>
            <span className="hud-c tr"></span>
            <span className="hud-c bl"></span>
            <span className="hud-c br"></span>
            <div className="num">{statWeeks} sem</div>
            <div className="lab">Para verlo</div>
          </div>
          <div className="hstat hud">
            <span className="hud-c tl"></span>
            <span className="hud-c tr"></span>
            <span className="hud-c bl"></span>
            <span className="hud-c br"></span>
            <div className="num">$0</div>
            <div className="lab">Personal extra</div>
          </div>
        </div>

        <a
          className="btn-wa"
          href="https://wa.me/523841029017?text=Hola%2C%20quiero%20la%20demo%20gratis%20de%20Ruta%20Pro%20Elite"
          target="_blank"
          rel="noreferrer"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="white">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
          </svg>
          <div className="btn-texts">
            <span className="btn-main">Ver mi negocio con claridad</span>
            <span className="btn-sub">Demo en vivo · 15 min · Decides con datos</span>
          </div>
        </a>
        <p className="hero-note">Demo gratis · Precio según tus rutas · Tú decides.</p>
      </section>

      {/* INFINITE CHINESE STYLE MARQUEE FOR NICHE SEGMENTS */}
      <div className="marquee-strip" aria-hidden="true">
        <div className="marquee-inner">
          <span className="mq-item"><span className="mq-dot"></span>🌽 Tortillerías</span>
          <span className="mq-item"><span className="mq-dot"></span>🥖 Panaderías</span>
          <span className="mq-item"><span className="mq-dot"></span>💧 Purificadoras</span>
          <span className="mq-item"><span className="mq-dot"></span>🥑 Frutas y Verduras</span>
          <span className="mq-item"><span className="mq-dot"></span>🥛 Lácteos</span>
          <span className="mq-item"><span className="mq-dot"></span>🍗 Pollerías</span>
          <span className="mq-item"><span className="mq-dot"></span>🥩 Carnicerías</span>
          <span className="mq-item"><span className="mq-dot"></span>🛒 Abarrotes</span>
          <span className="mq-item"><span className="mq-dot"></span>🌽 Tortillerías</span>
          <span className="mq-item"><span className="mq-dot"></span>🥖 Panaderías</span>
          <span className="mq-item"><span className="mq-dot"></span>💧 Purificadoras</span>
          <span className="mq-item"><span className="mq-dot"></span>🥑 Frutas y Verduras</span>
          <span className="mq-item"><span className="mq-dot"></span>🥛 Lácteos</span>
          <span className="mq-item"><span className="mq-dot"></span>🍗 Pollerías</span>
          <span className="mq-item"><span className="mq-dot"></span>🥩 Carnicerías</span>
          <span className="mq-item"><span className="mq-dot"></span>🛒 Abarrotes</span>
        </div>
      </div>

      {/* PAIN POINTS SECTION */}
      <section className="section-pain reveal">
        <p className="sec-eyebrow pain-eye">No es tu culpa</p>
        <h2 className="sec-title">El problema no eres tú.<br />Es operar a ciegas.</h2>
        <div className="pain-list">
          <div className="pain-item">
            <div className="pi">😰</div>
            <span>Trabajas más que nadie — pero <strong>no puedes ver</strong> dónde están tus repartidores hasta que regresan</span>
          </div>
          <div className="pain-item">
            <div className="pi">📄</div>
            <span>No es desorden: es que el fiado en papelitos <strong>fue diseñado para perderse</strong></span>
          </div>
          <div className="pain-item">
            <div className="pi">📵</div>
            <span>"No tuve señal" no es excusa de tu gente — <strong>es una falla del sistema que usan</strong></span>
          </div>
          <div className="pain-item">
            <div className="pi">💸</div>
            <span>La caja no cuadra, no porque alguien robe — <strong>sino porque nadie puede recordar 130 movimientos al día</strong></span>
          </div>
          <div className="pain-item">
            <div className="pi">😩</div>
            <span>Crees que crecer cuesta más gente y más motos — <strong>cuando lo que falta son datos, no manos</strong></span>
          </div>
        </div>
      </section>

      {/* BENTO BENEFICIOS */}
      <section className="section-bento reveal">
        <p className="sec-eyebrow gain-eye">Ruta Pro Elite resuelve todo</p>
        <h2 className="sec-title">Lo que ganas desde el primer día</h2>

        <div className="bento">
          {/* GPS Real-time */}
          <div className="bc c-azul wide tall">
            <span className="bc-icon">📍</span>
            <div className="bc-title">GPS en tiempo real de cada repartidor</div>
            <div className="bc-body">Ves dónde están, cuánto llevan cobrado y si la ruta va bien — desde tu celular, a cualquier hora, sin llamarlos.</div>
            <span className="bc-badge badge-azul">En vivo ahora</span>
          </div>

          {/* Fiado */}
          <div className="bc c-verde">
            <span className="bc-icon">📝</span>
            <div className="bc-title">Fiado bajo control</div>
            <div className="bc-body">Nombre, monto, fecha y quién lo autorizó. Sin papelitos.</div>
            <span className="bc-badge badge-verde">$0 perdido</span>
          </div>

          {/* Signal offline-first */}
          <div className="bc c-cian">
            <span className="bc-icon">📡</span>
            <div className="bc-title">Funciona sin señal</div>
            <div className="bc-body">Vende y cobra aunque esté en zona sin internet. Se sincroniza solo.</div>
            <span className="bc-badge badge-cian">100% offline</span>
          </div>

          {/* Caja cuadrada */}
          <div className="bc c-oro wide">
            <span className="bc-icon">💰</span>
            <div className="bc-title">Caja cuadrada todos los días — sin excepciones</div>
            <div className="bc-body">Saldo inicial al abrir, cada cobro en tiempo real, cierre exacto al centavo. Se acabaron los descuadres que nadie sabe explicar.</div>
            <span className="bc-badge badge-oro">Exacto al centavo</span>
          </div>

          {/* Panel de control */}
          <div className="bc c-vio">
            <span className="bc-icon">📊</span>
            <div className="bc-title">Tu negocio en una pantalla</div>
            <div className="bc-body">Ve cuánto va facturando tu negocio en este momento — desde donde estés.</div>
            <span className="bc-badge badge-vio">24/7</span>
          </div>

          {/* Optimización */}
          <div className="bc c-verde">
            <span className="bc-icon">🚀</span>
            <div className="bc-title">+62% entregas, mismo personal</div>
            <div className="bc-body">Rutas optimizadas solas. Menos gasolina, más clientes, cero contrataciones.</div>
            <span className="bc-badge badge-verde">Mismos repartidores</span>
          </div>
        </div>
      </section>

      {/* REAL FACTS SECTION */}
      <section className="section-pain reveal" style={{ paddingTop: '4px' }}>
        <p className="sec-eyebrow how-eye">Por qué no somos una página bonita más</p>
        <h2 className="sec-title">Datos, no promesas.</h2>

        <div className="pain-list">
          <div className="pain-item" style={{ background: 'rgba(59,123,255,.05)', borderColor: 'rgba(59,123,255,.18)' }}>
            <div className="pi" style={{ background: 'rgba(59,123,255,.12)' }}>⚙️</div>
            <span><strong>Software real, desarrollado en México.</strong> Arquitectura offline-first: tu operación se registra en el dispositivo y se sincroniza sola al volver la señal. Por eso funciona donde otros fallan.</span>
          </div>
          <div className="pain-item" style={{ background: 'rgba(59,123,255,.05)', borderColor: 'rgba(59,123,255,.18)' }}>
            <div className="pi" style={{ background: 'rgba(59,123,255,.12)' }}>🔒</div>
            <span><strong>Tus datos son tuyos.</strong> Cifrados, respaldados y nunca compartidos ni vendidos. Tu información de ventas y clientes no es nuestro producto — el software lo es.</span>
          </div>
          <div className="pain-item" style={{ background: 'rgba(59,123,255,.05)', borderColor: 'rgba(59,123,255,.18)' }}>
            <div className="pi" style={{ background: 'rgba(59,123,255,.12)' }}>🚫</div>
            <span><strong>Lo que NO hacemos:</strong> no prometemos "duplicar tus ventas en 7 días", no pedimos pagos por adelantado antes de que veas el sistema funcionando, y no desaparecemos después de venderte.</span>
          </div>
          <div className="pain-item" style={{ background: 'rgba(59,123,255,.05)', borderColor: 'rgba(59,123,255,.18)' }}>
            <div className="pi" style={{ background: 'rgba(59,123,255,.12)' }}>📐</div>
            <span><strong>Precio transparente según tus rutas.</strong> En la demo ves el costo exacto para tu operación — con números sobre la mesa, antes de decidir nada.</span>
          </div>
        </div>
      </section>

      {/* SOCIAL PROOF / CASES COMPONENT */}
      <section className="section-proof reveal">
        <p className="sec-eyebrow proof-eye">Casos reales</p>
        <h2 className="sec-title">Negocios reales. Resultados reales.</h2>

        <div className="carousel-wrap">
          <div className="carousel-track" ref={trackRef} onScroll={handleCarouselScroll}>
            {/* CASO 1 */}
            <div className="proof-card c1">
              <div className="proof-q">"</div>
              <p className="proof-text">
                Llevo 23 años con la tortillería y siempre operé con libreta.
                La mera verdad, al principio mis muchachos renegaban del sistema.
                A la segunda semana ya nadie quería volver a la libreta.
                Hoy <strong>desde el desayuno ya sé cómo va el día</strong> —
                pasamos de 80 a <span className="hl">131 entregas diarias</span> con los mismos 3 repartidores.
              </p>
              <div className="proof-bento">
                <div className="pm"><div className="n">131</div><div className="l">Entregas/día (antes 80)</div></div>
                <div className="pm"><div className="n">6</div><div className="l">Semanas para lograrlo</div></div>
                <div className="pm"><div className="n">3</div><div className="l">Mismos repartidores</div></div>
                <div className="pm"><div className="n">23</div><div className="l">Años de negocio</div></div>
              </div>
              <div className="proof-sig">
                <div className="proof-av">🌽</div>
                <div>
                  <div className="proof-name">Don Francisco · 58 años</div>
                  <div className="proof-role">Tortillería La Favorita · Cliente desde 2025</div>
                </div>
              </div>
            </div>

            {/* CASO 2 */}
            <div className="proof-card c2">
              <div className="proof-q">"</div>
              <p className="proof-text">
                Mi pesadilla era el fiado. Tenía clientas que me debían desde hacía meses
                y me daba pena cobrarles porque ni yo sabía cuánto era.
                Con el registro en el sistema, <strong>el cobro se volvió natural, sin pleitos</strong>.
                En cuatro meses recuperé <span className="hl">$17,420 que daba por perdidos</span>.
              </p>
              <div className="proof-bento">
                <div className="pm"><div className="n">$17,420</div><div className="l">Fiado recuperado</div></div>
                <div className="pm"><div className="n">4</div><div className="l">Meses</div></div>
                <div className="pm"><div className="n">0</div><div className="l">Pleitos con clientas</div></div>
                <div className="pm"><div className="n">100%</div><div className="l">Cobros con registro</div></div>
              </div>
              <div className="proof-sig">
                <div className="proof-av">🥖</div>
                <div>
                  <div className="proof-name">María Belén</div>
                  <div className="proof-role">Panadería El Buen Sabor · 2 rutas de reparto</div>
                </div>
              </div>
            </div>

            {/* CASO 3 */}
            <div className="proof-card c3">
              <div className="proof-q">"</div>
              <p className="proof-text">
                Mis rutas pasan por rancherías donde no entra la señal ni de chiste.
                Yo pensaba que estos sistemas eran pura ciudad.
                Pero funciona sin internet de verdad: el muchacho registra todo allá arriba
                y <strong>cuando baja al pueblo, se sincroniza solo</strong>.
                El corte del día <span className="hl">cuadra al centavo</span> desde octubre.
              </p>
              <div className="proof-bento">
                <div className="pm"><div className="n">4</div><div className="l">Rutas sin señal</div></div>
                <div className="pm"><div className="n">100%</div><div className="l">Datos sincronizados</div></div>
                <div className="pm"><div className="n">+38%</div><div className="l">Más clientes/día</div></div>
                <div className="pm"><div className="n">0</div><div className="l">Descuadres desde oct.</div></div>
              </div>
              <div className="proof-sig">
                <div className="proof-av">💧</div>
                <div>
                  <div className="proof-name">Don Ramiro · 46 años</div>
                  <div className="proof-role">Purificadora de agua · Reparto rural</div>
                </div>
              </div>
            </div>

            {/* CASO 4 */}
            <div className="proof-card c4">
              <div className="proof-q">"</div>
              <p className="proof-text">
                Me la pasaba marcándole a mis choferes cada hora — y ellos, con razón, se fastidiaban.
                Ahora <strong>los veo en el mapa y los dejo trabajar en paz</strong>.
                Con las rutas optimizadas bajé como <span className="hl">30% el gasto de gasolina</span>,
                que en cinco unidades es muchísimo dinero al mes.
              </p>
              <div className="proof-bento">
                <div className="pm"><div className="n">-30%</div><div className="l">Gasto en gasolina</div></div>
                <div className="pm"><div className="n">5</div><div className="l">Unidades en mapa</div></div>
                <div className="pm"><div className="n">+52%</div><div className="l">Entregas por día</div></div>
                <div className="pm"><div className="n">0</div><div className="l">Llamadas de "¿dónde andas?"</div></div>
              </div>
              <div className="proof-sig">
                <div className="proof-av">🥛</div>
                <div>
                  <div className="proof-name">Don Jorge · 54 años</div>
                  <div className="proof-role">Lácteos y Abarrotes El Rancho · 5 unidades</div>
                </div>
              </div>
            </div>

            {/* CASO 5 */}
            <div className="proof-card c1">
              <div className="proof-q">"</div>
              <p className="proof-text">
                Yo le reparto fruta y verdura a fondas y cocinas económicas desde las 5 de la mañana.
                Cada fonda pide distinto y casi todas piden fiado hasta el viernes.
                Antes batallaba con las cuentas de cada quien.
                Ahora <strong>cada entrega queda registrada al momento</strong> y el viernes {""}
                <span className="hl">cobro todo sin discusiones ni "yo creí que era menos"</span>.
              </p>
              <div className="proof-bento">
                <div className="pm"><div className="n">34</div><div className="l">Fondas atendidas</div></div>
                <div className="pm"><div className="n">100%</div><div className="l">Entregas registradas</div></div>
                <div className="pm"><div className="n">0</div><div className="l">Discusiones de cobro</div></div>
                <div className="pm"><div className="n">5 AM</div><div className="l">Inicio de ruta diaria</div></div>
              </div>
              <div className="proof-sig">
                <div className="proof-av">🥑</div>
                <div>
                  <div className="proof-name">Don Beto · 44 años</div>
                  <div className="proof-role">Frutas y Verduras · Reparto a fondas</div>
                </div>
              </div>
            </div>

            {/* CASO 6 */}
            <div className="proof-card c2">
              <div className="proof-q">"</div>
              <p className="proof-text">
                Heredé la pollería de mi papá y él todo lo traía en la cabeza.
                Cuando faltó, nadie sabía ni quién debía ni cuánto.
                Hoy todo está en el sistema: <strong>si mañana yo no estoy, el negocio sigue caminando</strong>.
                Eso no tiene precio — es <span className="hl">tranquilidad para mi familia</span>.
              </p>
              <div className="proof-bento">
                <div className="pm"><div className="n">2ª</div><div className="l">Generación al mando</div></div>
                <div className="pm"><div className="n">100%</div><div className="l">Operación documentada</div></div>
                <div className="pm"><div className="n">+45%</div><div className="l">Clientes nuevos al año</div></div>
                <div className="pm"><div className="n">1</div><div className="l">Sistema, cero libretas</div></div>
              </div>
              <div className="proof-sig">
                <div className="proof-av">🍗</div>
                <div>
                  <div className="proof-name">Karina · 33 años</div>
                  <div className="proof-role">Pollería San Miguel · 3 repartidores</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Dots track indicators */}
        <div className="carousel-dots">
          {[...Array(totalCards)].map((_, idx) => (
            <div
              key={idx}
              className={`cdot ${currentCarouselIdx === idx ? 'active' : ''}`}
              onClick={() => goToCarouselIndex(idx)}
            ></div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="section-how reveal">
        <p className="sec-eyebrow how-eye">Así de fácil</p>
        <h2 className="sec-title">Tres pasos y tu negocio cambia</h2>
        <div className="steps">
          <div className="step">
            <div className="step-n">1</div>
            <div>
              <div className="step-t">Agenda tu demo de 15 minutos</div>
              <div className="step-d">Gratis, sin compromisos. Por video o en tu negocio. Tú eliges.</div>
            </div>
          </div>
          <div className="step">
            <div className="step-n">2</div>
            <div>
              <div className="step-t">Ves el sistema con tus números</div>
              <div className="step-d">No una presentación genérica — te mostramos con la operación real de tu negocio.</div>
            </div>
          </div>
          <div className="step">
            <div className="step-n">3</div>
            <div>
              <div className="step-t">Tú decides si es para ti</div>
              <div className="step-d">Sin presión, sin contratos en la primera llamada. Si no convence, quedamos como amigos.</div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ ACCORDIONS */}
      <section className="section-faq reveal">
        <p className="sec-eyebrow faq-eye">Lo que más preguntan</p>
        <h2 className="sec-title">Dudas frecuentes</h2>
        <div className="faq-list">
          {[
            {
              q: '¿Mis repartidores saben usarlo?',
              a: 'Si saben mandar un WhatsApp, ya saben usar Ruta Pro. La app del repartidor es tan simple como pedir un Uber — diseñada para la calle, no para ingenieros.'
            },
            {
              q: '¿Cuánto cuesta?',
              a: 'El precio depende del tamaño de tu operación. En la demo te damos el costo exacto para tu negocio — junto al retorno que puedes esperar. No cobramos por hablar contigo.'
            },
            {
              q: '¿Y si no hay señal en la ruta?',
              a: 'Funciona al 100% sin internet. Tu repartidor sigue vendiendo, cobrando y registrando. Todo se sincroniza automáticamente cuando vuelve la señal — sin perder un dato.'
            },
            {
              q: '¿Cuánto tarda en funcionar?',
              a: 'La mayoría de los negocios están operando el mismo día de la instalación. Sin semanas de capacitación ni setups complicados.'
            },
            {
              q: '¿Funciona para mi tipo de negocio?',
              a: 'Si tu negocio reparte y cobra en la calle, Ruta Pro es para ti: tortillerías, panaderías, fruterías, agua purificada, lácteos, carnicerías, pollerías, abarrotes y más. La demo se hace con la operación de tu giro específico.'
            }
          ].map((item, idx) => (
            <div
              key={idx}
              className={`faq-item ${openFaq[idx] ? 'open' : ''}`}
              onClick={() => toggleFaq(idx)}
            >
              <div className="faq-q">
                {item.q} <span className="faq-arr">▾</span>
              </div>
              {openFaq[idx] && <div className="faq-a">{item.a}</div>}
            </div>
          ))}
        </div>
      </section>

      {/* CTA FINAL */}
      <section className="section-cta reveal">
        <p className="cta-label">Mañana en la mañana</p>
        <h2 className="cta-title">Abre tu celular<br /><span>y ve todo claro</span></h2>
        <p className="cta-sub">Esa sensación de certeza — saber exactamente cómo va tu negocio antes del primer café — empieza con 15 minutos hoy.</p>

        <a
          className="btn-wa"
          href="https://wa.me/523841029017?text=Hola%2C%20quiero%20la%20demo%20gratis%20de%20Ruta%20Pro%20Elite"
          target="_blank"
          rel="noreferrer"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="white">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
          </svg>
          <div className="btn-texts">
            <span className="btn-main">Escribir por WhatsApp ahora</span>
            <span className="btn-sub">Te responden en menos de 1 hora</span>
          </div>
        </a>

        <div className="trust-row">
          <span className="trust-pill"><span className="ck">✓</span> Demo gratis</span>
          <span className="trust-pill"><span className="ck">✓</span> Precio según tus rutas</span>
          <span className="trust-pill"><span className="ck">✓</span> Tú decides</span>
        </div>
      </section>

      {/* STICKY CTA FOOTER */}
      <div className={`sticky-cta ${isStickyVisible ? 'visible' : ''}`} id="stickyCta">
        <a
          className="btn-wa"
          href="https://wa.me/523841029017?text=Hola%2C%20quiero%20la%20demo%20gratis%20de%20Ruta%20Pro%20Elite"
          target="_blank"
          rel="noreferrer"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="white">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
          </svg>
          <div className="btn-texts">
            <span className="btn-main">Demo gratis por WhatsApp</span>
            <span className="btn-sub">15 min · Sin compromisos</span>
          </div>
        </a>
      </div>

      <div className="powered">
        <strong>ConnectX</strong> · Vendemos certeza, no promesas.<br />
        Tecnología para PyMEs de México y Latinoamérica.
      </div>


      {/* ══════════ FLOATING CHATBOT CONTROLS ══════════ */}
      <div className="chatbot-container">
        
        {/* Chat Widget Window */}
        <div className={`chatbot-window ${isChatOpen ? 'open' : ''}`}>
          
          {/* Header */}
          <div className="chat-header">
            <div className="chat-header-info">
              <div className="chat-avatar">🤖</div>
              <div>
                <span className="chat-title-text">Ruta Pro Bot</span>
                <span className="chat-status">
                  <span className="chat-status-dot"></span> Activo hoy
                </span>
              </div>
            </div>
            <button 
              onClick={() => setIsChatOpen(false)}
              className="text-slate-400 hover:text-white transition-colors cursor-pointer p-1 rounded-full hover:bg-white/5"
            >
              <X size={18} />
            </button>
          </div>

          {/* Messages List */}
          <div className="chat-messages">
            {messages.map((msg, index) => (
              <div key={index} className={`msg-bubble ${msg.role === 'user' ? 'user' : 'bot'}`}>
                {msg.content}
              </div>
            ))}
            
            {isLoadingChat && (
              <div className="msg-bubble bot">
                <div className="typing-indicator">
                  <span className="typing-dot"></span>
                  <span className="typing-dot"></span>
                  <span className="typing-dot"></span>
                </div>
              </div>
            )}
            <div ref={chatBottomRef}></div>
          </div>

          {/* Quick Suggestions list */}
          <div className="quick-suggest-container">
            {suggestions.map((suggestion, sIdx) => (
              <button
                key={sIdx}
                className="quick-suggest-btn"
                onClick={() => handleSendMessage(suggestion)}
                disabled={isLoadingChat}
              >
                {suggestion}
              </button>
            ))}
          </div>

          {/* Chat text input */}
          <div className="chat-input-area">
            <input
              type="text"
              className="chat-input"
              placeholder="Escribe tu duda aquí..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleSendMessage();
                }
              }}
              disabled={isLoadingChat}
            />
            <button
              className="chat-send-btn"
              onClick={() => handleSendMessage()}
              disabled={isLoadingChat || !chatInput.trim()}
            >
              <Send size={16} />
            </button>
          </div>
        </div>

        {/* Floating Bubble Button */}
        {!isChatOpen && (
          <button 
            className="chatbot-btn" 
            onClick={() => {
              setIsChatOpen(true);
              // Focus / scroll down
              setTimeout(() => {
                chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
              }, 100);
            }}
          >
            <span className="pulse-ring"></span>
            <MessageSquare size={26} className="text-white relative z-10" />
            
            {/* Intelligent Badge */}
            <span className="absolute -top-1 -right-1 flex h-4 w-4">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-4 w-4 bg-amber-500 justify-content-center items-center text-[8px] font-black text-black">AI</span>
            </span>
          </button>
        )}
      </div>
    </>
  );
}
