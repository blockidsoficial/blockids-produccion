
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import styles from './LandingPage.css';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import Navbar from './Navbar.jsx';
import Footer from './Footer.jsx';
import Aliados from './Aliados.jsx';

/* ── Mascota principal ───────────────────────────────────── */

// NUEVA MASCOTA: GATO PROGRAMADOR
import gatoProgramador from '../../assets/mascota/Gatito programador con laptop y auriculares.png';

//seccion 3 ¿como funciona?
import gatoConstruye from '../../assets/mascota/poses/gato-programando.png';
import gatoConecta from '../../assets/mascota/poses/gato-senalando.png';
import gatoAprende from '../../assets/mascota/poses/gato-leyendo.png';

//seccion 6 demo video
import gatoCelebrando from '../../assets/mascota/poses/gato-celebrando.png';

//seccion 8 conocenos - registrarse
import gatoSaludando from '../../assets/mascota/poses/gato-saludando.png';


/* ── Iconos ────────────────────────────────────────────────── */

import icoLogica from '../../assets/iconos/icono-logica-divertida.svg';
import icoBloques from '../../assets/iconos/icono-logica-2.svg';
import icoTecno from '../../assets/iconos/icono-tecnologia-2.svg';


/* ── Elementos decorativos ─────────────────────────────────── */

import cohete from '../../assets/elementos/cohete-volando.svg';
import estrellaAm from '../../assets/elementos/estrella-amarilla.svg';
import bloqueAzul from '../../assets/elementos/bloque-azul.svg';
import bloqueVerde from '../../assets/elementos/bloque-verde.svg';
import bloqueAmari from '../../assets/elementos/bloque-amarillo.svg';
import bloqueRojo from '../../assets/elementos/bloque-rojo.svg';
import diamantina from '../../assets/elementos/diamantina-suelto.svg';


/* ── Fondo Hero ────────────────────────────────────────────── */

import fondoNubes from '../../assets/fondos/fondo-nubes.svg';


// Video del entorno de BLOCKIDS
const VIDEO_ENTORNO_ID = 'f5G2u3QJWu0';

const VIDEO_ENTORNO_EMBED =
    `https://www.youtube-nocookie.com/embed/${VIDEO_ENTORNO_ID}?rel=0&modestbranding=1`;


/* ── BENEFICIOS ───────────────────────────────────────────── */

const BENEFICIOS = [
    {
        ico: icoLogica,
        titulo: 'Lógica divertida',
        desc: 'Aprenden pensamiento computacional jugando y resolviendo retos.',
        color: 'benVerde',
    },
    {
        ico: icoBloques,
        titulo: 'Bloques interactivos',
        desc: 'Acomodan bloques digitales de código como si fueran piezas de construcción, facilitando el aprendizaje.',
        color: 'benAzul',
    },
    {
        ico: icoTecno,
        titulo: 'Tecnología simple',
        desc: 'Interfaces amigables y seguras diseñadas especialmente para niños.',
        color: 'benAmarillo',
    },
];


/* ── PASOS ─────────────────────────────────────────────────── */

const PASOS = [
    {
        num: '1',
        titulo: 'Construye',
        desc: 'Usa bloques digitales para crear tu idea.',
        xolotl: gatoConstruye,
        color: '#4D96FF'
    },
    {
        num: '2',
        titulo: 'Conecta',
        desc: 'Conecta los bloques con la app de Blockids.',
        xolotl: gatoConecta,
        color: '#6BCB77'
    },
    {
        num: '3',
        titulo: 'Aprende',
        desc: 'Ve cómo tu código cobra vida y aprende jugando.',
        xolotl: gatoAprende,
        color: '#FFD93D'
    },
];


/* ── RUTA DASHBOARD ────────────────────────────────────────── */

const rutaDashboard = (rol) => {
    switch (rol) {
        case 'superadmin':
        case 'admin_escuela':
            return '/admin?vista=proyectos';

        case 'profesor':
            return '/profesor?vista=proyectos';

        case 'alumno':
            return '/alumno?vista=proyectos';

        default:
            return '/login';
    }
};


/* ── DIAPOSITIVAS DEL HERO ─────────────────────────────────── */

const DIAPOSITIVAS_HERO = [
    {
        inicio: '¡Crea, programa',
        resaltado: 'y sueña en grande!',
        bloques: [
            { tipo: 'Evento', texto: 'al presionar', detalle: 'bandera verde' },
            { tipo: 'Movimiento', texto: 'mover', detalle: '10 pasos' },
            { tipo: 'Apariencia', texto: 'decir', detalle: '¡Tú puedes!' },
            { tipo: 'Control', texto: 'por siempre', detalle: '↻' },
        ],
    },
    {
        inicio: 'Cada idea puede',
        resaltado: 'convertirse en algo increíble.',
        bloques: [
            { tipo: 'Evento', texto: 'al presionar', detalle: 'tecla espacio' },
            { tipo: 'Apariencia', texto: 'decir', detalle: '¡Tengo una idea!' },
            { tipo: 'Movimiento', texto: 'girar', detalle: '15 grados' },
            { tipo: 'Control', texto: 'repetir', detalle: '10 veces' },
        ],
    },
    {
        inicio: 'El futuro comienza',
        resaltado: 'con tu imaginación.',
        bloques: [
            { tipo: 'Evento', texto: 'al hacer clic', detalle: 'en este objeto' },
            { tipo: 'Movimiento', texto: 'ir a', detalle: 'posición inicial' },
            { tipo: 'Apariencia', texto: 'pensar', detalle: '¡Puedo lograrlo!' },
            { tipo: 'Control', texto: 'esperar', detalle: '1 segundo' },
        ],
    },
    {
        inicio: 'Aprende jugando,',
        resaltado: '¡crea sin límites!',
        bloques: [
            { tipo: 'Evento', texto: 'cuando', detalle: 'comience el juego' },
            { tipo: 'Movimiento', texto: 'deslizar', detalle: 'a una nueva idea' },
            { tipo: 'Apariencia', texto: 'mostrar', detalle: 'tu creatividad' },
            { tipo: 'Control', texto: 'por siempre', detalle: 'seguir creando ↻' },
        ],
    },
];


/* ── COMPONENTE PRINCIPAL ─────────────────────────────────── */

const LandingPage = ({ session, rolPerfil }) => {

    useDocumentTitle('Inicio');

    const [diapositivaActual, setDiapositivaActual] = useState(0);

    useEffect(() => {
        const intervalo = window.setInterval(() => {
            setDiapositivaActual(
                (actual) => (actual + 1) % DIAPOSITIVAS_HERO.length
            );
        }, 5000);

        return () => window.clearInterval(intervalo);
    }, []);

    const cambiarDiapositiva = (direccion) => {
        setDiapositivaActual((actual) =>
            (actual + direccion + DIAPOSITIVAS_HERO.length) %
            DIAPOSITIVAS_HERO.length
        );
    };

    const urlDashboard = session
        ? rutaDashboard(rolPerfil)
        : '/registro';


    return (
        <div className={styles.landing}>

            {/* ══════════ NAVBAR ══════════ */}

            <Navbar urlDashboard={urlDashboard} />


            {/* ══════════ HERO ══════════ */}

            <section
                id="inicio"
                className={styles.hero}
                style={{ backgroundImage: `url(${fondoNubes})` }}
            >

                {/* Elementos decorativos */}

                <img src={bloqueAzul}
                    className={`${styles.deco} ${styles.decoB1}`}
                    alt=""
                    aria-hidden="true"
                />

                <img src={bloqueVerde}
                    className={`${styles.deco} ${styles.decoB2}`}
                    alt=""
                    aria-hidden="true"
                />

                <img src={bloqueAmari}
                    className={`${styles.deco} ${styles.decoB3}`}
                    alt=""
                    aria-hidden="true"
                />

                <img src={bloqueRojo}
                    className={`${styles.deco} ${styles.decoB4}`}
                    alt=""
                    aria-hidden="true"
                />

                <img src={estrellaAm}
                    className={`${styles.deco} ${styles.decoS1}`}
                    alt=""
                    aria-hidden="true"
                />

                <img src={estrellaAm}
                    className={`${styles.deco} ${styles.decoS2}`}
                    alt=""
                    aria-hidden="true"
                />


                <div className={styles.heroContent}>

                    <div className={styles.heroLeft}>

                        <div className={styles.heroCarousel}>

                            <div className={styles.heroCarouselEncabezado}>

                                <div className={styles.heroCarouselEtiqueta}>
                                    <span className={styles.heroCarouselPunto} />
                                    IDEAS QUE SE CONVIERTEN EN CÓDIGO
                                </div>

                                <div className={styles.heroCarouselControles}>

                                    <button
                                        type="button"
                                        className={styles.heroFlecha}
                                        onClick={() => cambiarDiapositiva(-1)}
                                        aria-label="Ver tarjetas anteriores"
                                    >
                                        ‹
                                    </button>

                                    <div
                                        className={styles.heroIndicadores}
                                        aria-label="Seleccionar frase"
                                    >
                                        {DIAPOSITIVAS_HERO.map((diapositiva, indice) => (
                                            <button
                                                key={diapositiva.inicio}
                                                type="button"
                                                className={`${styles.heroIndicador} ${
                                                    indice === diapositivaActual
                                                        ? styles.heroIndicadorActivo
                                                        : ''
                                                }`}
                                                onClick={() => setDiapositivaActual(indice)}
                                                aria-label={`Mostrar frase ${indice + 1}`}
                                                aria-current={
                                                    indice === diapositivaActual
                                                        ? 'true'
                                                        : undefined
                                                }
                                            />
                                        ))}
                                    </div>

                                    <button
                                        type="button"
                                        className={styles.heroFlecha}
                                        onClick={() => cambiarDiapositiva(1)}
                                        aria-label="Ver tarjetas siguientes"
                                    >
                                        ›
                                    </button>

                                </div>
                            </div>


                            <div
                                className={styles.heroCarruselVentana}
                                aria-label="Carrusel horizontal de bloques de programación y frases motivacionales"
                            >
                                <div
                                    className={styles.heroCarruselPista}
                                    style={{
                                        transform: `translateX(-${diapositivaActual * 264}px)`
                                    }}
                                >
                                    {[...DIAPOSITIVAS_HERO, ...DIAPOSITIVAS_HERO].map(
                                        (diapositiva, indiceTarjeta) => (

                                            <article
                                                key={`${diapositiva.inicio}-${indiceTarjeta}`}
                                                className={styles.heroTarjeta}
                                                aria-hidden={
                                                    indiceTarjeta >= DIAPOSITIVAS_HERO.length
                                                }
                                            >

                                                <div
                                                    className={styles.heroTarjetaBloques}
                                                    aria-label="Bloques de programación"
                                                >
                                                    {diapositiva.bloques.slice(0, 3).map(
                                                        (bloque, indice) => (

                                                            <div
                                                                key={`${indiceTarjeta}-${indice}`}
                                                                className={`${styles.scratchBlock} ${
                                                                    styles[`scratch${bloque.tipo}`]
                                                                }`}
                                                                style={{
                                                                    animationDelay: `${indice * 90}ms`
                                                                }}
                                                            >
                                                                <span>{bloque.texto}</span>
                                                                <strong>{bloque.detalle}</strong>
                                                            </div>

                                                        )
                                                    )}
                                                </div>


                                                <div className={styles.heroTarjetaTexto}>

                                                    <span className={styles.heroTarjetaEtiqueta}>
                                                        BLOCKIDS TE INSPIRA
                                                    </span>

                                                    <h2>
                                                        {diapositiva.inicio}{' '}
                                                        <span>{diapositiva.resaltado}</span>
                                                    </h2>

                                                    <p>
                                                        Imagina, experimenta y crea algo increíble.
                                                    </p>

                                                </div>

                                            </article>

                                        )
                                    )}
                                </div>
                            </div>

                        </div>


                        {/* Botón principal */}

                        <div className={styles.heroButtons}>
                            <Link
                                to={urlDashboard}
                                className={styles.btnPrimario}
                            >
                                {session
                                    ? 'Ir a mi panel →'
                                    : '¡Comienza a crear! →'}
                            </Link>
                        </div>

                    </div>


                    {/* ══════════ NUEVA MASCOTA: GATO PROGRAMADOR ══════════ */}

                    <div className={styles.heroRight}>

                        <img
                            src={gatoProgramador}
                            alt="Gato programador de BLOCKIDS"
                            className={styles.xolotlHero}
                        />

                    </div>

                </div>

            </section>


            {/* ══════════ BENEFICIOS ══════════ */}

            <section className={styles.beneficiosSection}>
                <div className={styles.container}>

                    <div className={styles.beneficiosGrid}>

                        {BENEFICIOS.map((b) => (
                            <div
                                key={b.titulo}
                                className={`${styles.benCard} ${styles[b.color]}`}
                            >
                                <img
                                    src={b.ico}
                                    alt={b.titulo}
                                    className={styles.benIco}
                                />

                                <h3 className={styles.benTitulo}>
                                    {b.titulo}
                                </h3>

                                <p className={styles.benDesc}>
                                    {b.desc}
                                </p>
                            </div>
                        ))}

                    </div>
                </div>
            </section>


            {/* ══════════ CÓMO FUNCIONA ══════════ */}

            <section className={styles.comoSection}>
                <div className={styles.container}>

                    <h2 className={styles.secTitulo}>
                        ¿Cómo funciona?
                    </h2>

                    <div className={styles.pasosGrid}>

                        {PASOS.map((p, i) => (

                            <div
                                key={p.titulo}
                                className={styles.pasoCard}
                            >

                                <img
                                    src={p.xolotl}
                                    alt={p.titulo}
                                    className={styles.pasoGatito}
                                />

                                <div
                                    className={styles.pasoNum}
                                    style={{ background: p.color }}
                                >
                                    {p.num}
                                </div>

                                <h3
                                    className={styles.pasoTitulo}
                                    style={{ color: p.color }}
                                >
                                    {p.titulo}
                                </h3>

                                <p className={styles.pasoDesc}>
                                    {p.desc}
                                </p>

                                {i < PASOS.length - 1 && (
                                    <span className={styles.pasoArrow}>
                                        →
                                    </span>
                                )}

                            </div>

                        ))}

                    </div>
                </div>
            </section>


            {/* ══════════ DEMO ══════════ */}

            <section id="demo" className={styles.demoSection}>
                <div className={styles.container}>

                    <div className={styles.demoCard}>

                        <div className={styles.demoTexto}>

                            <h2 className={styles.demoTitulo}>
                                Mira cómo se usa el entorno de Blockids
                            </h2>

                            <p className={styles.demoDesc}>
                                Un recorrido por el editor de bloques : BLOCKIDS cómo abrir un
                                proyecto, armar tu lógica arrastrando bloques y ejecutar tu código.
                                Los alumnos crean proyectos digitales y los maestros evalúan desde un solo
                                lugar. Todo en la nube.
                            </p>

                            <div className={styles.demoButtons}>
                                <Link
                                    to="/registro"
                                    className={styles.btnDemoSecundario}
                                >
                                    Registrarse
                                </Link>
                            </div>

                        </div>


                        <div className={styles.demoImgWrap}>

                            <div className={styles.demoVideo}>
                                <iframe
                                    className={styles.demoIframe}
                                    src={VIDEO_ENTORNO_EMBED}
                                    title="Cómo se usa el entorno de Blockids"
                                    loading="lazy"
                                    referrerPolicy="strict-origin-when-cross-origin"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                    allowFullScreen
                                />
                            </div>

                            <img
                                src={gatoCelebrando}
                                alt="Gato programador de BLOCKIDS"
                                className={styles.demoGatito}
                            />

                        </div>

                    </div>
                </div>
            </section>


            {/* ══════════ ALIADOS / COMUNIDAD ══════════ */}

            <Aliados />


            {/* ══════════ CTA FINAL ══════════ */}

            <section className={styles.ctaSection}>

                <img
                    src={gatoSaludando}
                    alt="Gato Programador Saludando"
                    aria-hidden="true"
                    className={styles.ctaGatito}
                />

                <img
                    src={cohete}
                    alt=""
                    aria-hidden="true"
                    className={styles.ctaCohete}
                />

                <img
                    src={estrellaAm}
                    alt=""
                    aria-hidden="true"
                    className={styles.ctaEstrella1}
                />

                <img
                    src={estrellaAm}
                    alt=""
                    aria-hidden="true"
                    className={styles.ctaEstrella2}
                />

                <img
                    src={diamantina}
                    alt=""
                    aria-hidden="true"
                    className={styles.ctaDiamantina}
                />


                <div className={styles.ctaContenido}>

                    <h2 className={styles.ctaTitulo}>
                        ¡Empieza hoy la aventura de aprender!
                    </h2>

                    <p className={styles.ctaDesc}>
                        Cursos divertidos, retos increíbles y mucho por descubrir.
                    </p>

                    <Link
                        to={urlDashboard}
                        className={styles.btnCta}
                    >
                        {session ? 'Ir a mi panel →' : 'Registro'}
                    </Link>

                </div>

            </section>


            {/* ══════════ FOOTER ══════════ */}

            <Footer />

        </div>
    );
};


LandingPage.propTypes = {
    session: PropTypes.object,
};

export default LandingPage;


