import React, { useState, useEffect } from 'react';
import styles from './VistaMinijuegos.css';

import bloqueAzul     from '../../../assets/elementos/bloque-azul.svg';
import bloqueAmarillo from '../../../assets/elementos/bloque-amarillo.svg';
import bloqueMorado   from '../../../assets/elementos/bloque-morado.svg';
import estrellaAm     from '../../../assets/elementos/estrella-amarilla.svg';
import { obtenerProgreso, completarJuego } from '../../../services/progresoMiniJuegos';
// ============================================================
// VISTA PRINCIPAL
// ============================================================

function VistaMinijuegos({ onVolver }) {

    const [juegoActivo, setJuegoActivo] = useState(null);
    const [filtroActivo, setFiltroActivo] = useState('todos');
    const [xp, setXp] = useState(0);
    const [racha, setRacha] = useState(0);
    const [nivel, setNivel] = useState(1);
    const [cargandoProgreso, setCargandoProgreso] = useState(true);

    // Cargar las estadísticas guardadas en Supabase al entrar.
    useEffect(() => {
        let componenteActivo = true;

        const cargar = async () => {
            try {
                const progreso = await obtenerProgreso();

                if (componenteActivo) {
                    setXp(progreso.xp ?? 0);
                    setRacha(progreso.racha ?? 0);
                    setNivel(progreso.nivel ?? 1);
                }
            } catch (error) {
                console.error('No se pudo cargar el progreso de minijuegos:', error);
            } finally {
                if (componenteActivo) {
                    setCargandoProgreso(false);
                }
            }
        };

        cargar();

        return () => {
            componenteActivo = false;
        };
    }, []);

    // Registrar en Supabase el juego completado.
    const ganarXP = async (juego) => {
        try {
            const resultado = await completarJuego(juego);

            if (resultado?.progreso) {
                setXp(resultado.progreso.xp ?? 0);
                setRacha(resultado.progreso.racha ?? 0);
                setNivel(resultado.progreso.nivel ?? 1);
            }

            if (resultado?.yaJugadoHoy) {
                window.alert(
                    'Ya ganaste XP con este minijuego hoy. Puedes volver a jugarlo mañana para ganar XP nuevamente.'
                );
            } else if (resultado?.xpGanada > 0) {
                window.alert(`¡Completaste el juego y ganaste ${resultado.xpGanada} XP!`);
            }

            return resultado;
        } catch (error) {
            console.error('No se pudo guardar el progreso:', error);
            window.alert(
                error?.message ||
                'No se pudo guardar tu progreso. Verifica que hayas iniciado sesión e inténtalo de nuevo.'
            );
            return null;
        }
    };


    // ========================================================
    // SI HAY UN JUEGO ABIERTO
    // ========================================================
    if (juegoActivo === 'numero') {
        return (
            <JuegoNumero
                onVolver={() => setJuegoActivo(null)}
                ganarXP={() => ganarXP('adivinaNumero')} />
        );
    }

    if (juegoActivo === 'memoria') {
        return (
            <JuegoMemoria
                onVolver={() => setJuegoActivo(null)}
                ganarXP={() => ganarXP('memoriaCodigo')} />
        );
    }

    if (juegoActivo === 'secuencia') {
        return (
            <JuegoSecuencia
                onVolver={() => setJuegoActivo(null)}
                ganarXP={() => ganarXP('secuenciaLogica')} />
        );
    }

    if (juegoActivo === 'laberinto') {
        return (
            <JuegoLaberinto
                onVolver={() => setJuegoActivo(null)}
                ganarXP={() => ganarXP('laberintoXolotl')} />
        );
    }


    // ========================================================
    // PANTALLA DE MINIJUEGOS
    // ========================================================
    return (
        <div className={styles.minijuegos}>

            {/* Decoraciones */}

            <img
                src={bloqueAzul}
                alt=""
                aria-hidden="true"
                className={`${styles.deco} ${styles.decoB1}`} />

            <img
                src={bloqueAmarillo}
                alt=""
                aria-hidden="true"
                className={`${styles.deco} ${styles.decoB2}`} />

            <img
                src={bloqueMorado}
                alt=""
                aria-hidden="true"
                className={`${styles.deco} ${styles.decoB3}`} />

            <img
                src={estrellaAm}
                alt=""
                aria-hidden="true"
                className={`${styles.deco} ${styles.decoS1}`} />


            {/* ENCABEZADO */}

            <header className={styles.minijuegosHeader}>

                <h1>
                    🎮 Minijuegos de Lógica
                </h1>

                <p>
                    Fortalece tus habilidades de algoritmos, retención y
                    análisis resolviendo retos interactivos.
                </p>

            </header>


            {/* ESTADÍSTICAS */}

            <section className={styles.stats}>

                <div className={styles.statCard}>

                    <div className={styles.statIcon}>
                        ⭐
                    </div>

                    <div className={styles.statInfo}>
                        <span>XP Ganados</span>
                        <strong>{cargandoProgreso ? 'Cargando...' : `${xp} XP`}</strong>
                    </div>

                </div>


                <div className={styles.statCard}>

                    <div className={styles.statIcon}>
                        🔥
                    </div>

                    <div className={styles.statInfo}>
                        <span>Racha</span>
                        <strong>{cargandoProgreso ? 'Cargando...' : `${racha} ${racha === 1 ? 'día' : 'días'}`}</strong>
                    </div>

                </div>


                <div className={styles.statCard}>

                    <div className={styles.statIcon}>
                        🛡️
                    </div>

                    <div className={styles.statInfo}>
                        <span>Nivel</span>
                        <strong>{cargandoProgreso ? 'Cargando...' : `Nivel ${nivel}`}</strong>
                    </div>

                </div>

            </section>


            {/* VOLVER */}

            <button
                type="button"
                className={styles.btnVolver}
                onClick={onVolver}
            >
                ← Volver al Inicio
            </button>


            {/* FILTROS */}
            <section className={styles.filtros}>
                <div className={styles.filtrosTitulo}>
                    Filtrar por:
                </div>

                <div className={styles.filtrosBotones}>
                    <button
                        type="button"
                        className={`${styles.filtroBtn} ${
                            filtroActivo === 'todos' ? styles.activo : ''
                        }`}
                        onClick={() => setFiltroActivo('todos')}
                    >
                        Todos (4)
                    </button>

                    <button
                        type="button"
                        className={`${styles.filtroBtn} ${
                            filtroActivo === 'logica' ? styles.activo : ''
                        }`}
                        onClick={() => setFiltroActivo('logica')}
                    >
                        🧠 Lógica
                    </button>

                    <button
                        type="button"
                        className={`${styles.filtroBtn} ${
                            filtroActivo === 'sintaxis' ? styles.activo : ''
                        }`}
                        onClick={() => setFiltroActivo('sintaxis')}
                    >
                        💻 Sintaxis
                    </button>

                    <button
                        type="button"
                        className={`${styles.filtroBtn} ${
                            filtroActivo === 'patrones' ? styles.activo : ''
                        }`}
                        onClick={() => setFiltroActivo('patrones')}
                    >
                        ⚡ Patrones
                    </button>
                </div>
            </section>


            {/* =================================================
                TARJETAS
            ================================================= */}

            <section className={styles.juegosGrid}>


                {/* ================================
                ADIVINA EL NÚMERO
            ================================= */}

                {(filtroActivo === 'todos' || filtroActivo === 'logica') && (
                <article className={styles.juegoCard}>

                    <div className={styles.juegoPortada}>

                        <span className={styles.dificultad}>
                            Fácil
                        </span>

                        <div className={styles.juegoIcono}>
                            🎯
                        </div>

                    </div>


                    <div className={styles.juegoContenido}>

                        <h2>
                            Adivina el Número
                        </h2>

                        <p className={styles.juegoDescripcion}>
                            Encuentra el número secreto utilizando
                            pistas para descubrirlo en pocos intentos.
                        </p>


                        <div className={styles.juegoInfo}>

                            <span className={`${styles.juegoTag} ${styles.juegoXp}`}>
                                ⭐ +50 XP
                            </span>

                            <span className={styles.juegoTag}>
                                Pensamiento Lógico
                            </span>

                        </div>


                        <button
                            className={styles.btnJugar}
                            onClick={() => setJuegoActivo('numero')}
                        >
                            Jugar Ahora →
                        </button>

                    </div>

                </article>
                )}


                {/* ================================
                MEMORIA
            ================================= */}

                {(filtroActivo === 'todos' || filtroActivo === 'sintaxis') && (
                <article className={styles.juegoCard}>

                    <div className={styles.juegoPortada}>

                        <span className={styles.dificultad}>
                            Intermedio
                        </span>

                        <div className={styles.juegoIcono}>
                            🧩
                        </div>

                    </div>


                    <div className={styles.juegoContenido}>

                        <h2>
                            Memoria de Código
                        </h2>

                        <p className={styles.juegoDescripcion}>
                            Encuentra las parejas de instrucciones
                            de programación asociadas.
                        </p>


                        <div className={styles.juegoInfo}>

                            <span className={`${styles.juegoTag} ${styles.juegoXp}`}>
                                ⭐ +75 XP
                            </span>

                            <span className={styles.juegoTag}>
                                Sintaxis y Comandos
                            </span>

                        </div>


                        <button
                            className={styles.btnJugar}
                            onClick={() => setJuegoActivo('memoria')}
                        >
                            Jugar Ahora →
                        </button>

                    </div>

                </article>
                )}


                {/* ================================
                SECUENCIA
            ================================= */}

                {(filtroActivo === 'todos' || filtroActivo === 'patrones') && (
                <article className={styles.juegoCard}>

                    <div className={styles.juegoPortada}>

                        <span className={styles.dificultad}>
                            Desafío
                        </span>

                        <div className={styles.juegoIcono}>
                            🧠
                        </div>

                    </div>


                    <div className={styles.juegoContenido}>

                        <h2>
                            Secuencia Lógica
                        </h2>

                        <p className={styles.juegoDescripcion}>
                            Memoriza y repite el patrón secuencial
                            en el orden correcto.
                        </p>


                        <div className={styles.juegoInfo}>

                            <span className={`${styles.juegoTag} ${styles.juegoXp}`}>
                                ⭐ +100 XP
                            </span>

                            <span className={styles.juegoTag}>
                                Algoritmos y Patrones
                            </span>

                        </div>


                        <button
                            className={styles.btnJugar}
                            onClick={() => setJuegoActivo('secuencia')}
                        >
                            Jugar Ahora →
                        </button>

                    </div>

                </article>
                )}

                {/* ================================
                    LABERINTO DEL GATITO
                ================================= */}
                {(filtroActivo === 'todos' || filtroActivo === 'logica') && (
                <article className={styles.juegoCard}>
                    <div className={`${styles.juegoPortada} ${styles.portadaLaberinto}`}>
                        <span className={styles.dificultad}>Aventura</span>
                        <div className={styles.juegoIcono}>🧭</div>
                    </div>

                    <div className={styles.juegoContenido}>
                        <h2>Laberinto del Gatito</h2>
                        <p className={styles.juegoDescripcion}>
                            Ayuda a Gatito a encontrar la salida. Planea tus movimientos,
                            evita las paredes y supera tres laberintos.
                        </p>

                        <div className={styles.juegoInfo}>
                            <span className={`${styles.juegoTag} ${styles.juegoXp}`}>
                                ⭐ +125 XP
                            </span>
                            <span className={styles.juegoTag}>
                                Secuencias y orientación
                            </span>
                        </div>

                        <button
                            className={styles.btnJugar}
                            onClick={() => setJuegoActivo('laberinto')}
                        >
                            Jugar Ahora →
                        </button>
                    </div>
                </article>
                )}

            </section>

        </div>
    );
}


// ============================================================
// JUEGO 1 — ADIVINA EL NÚMERO
// ============================================================

const JuegoNumero = ({ onVolver, ganarXP }) => {

    const generarNumero = () =>
        Math.floor(Math.random() * 100) + 1;


    const [numeroSecreto, setNumeroSecreto] = useState(generarNumero);

    const [intento, setIntento] = useState('');

    const [mensaje, setMensaje] = useState(
        'Estoy pensando en un número del 1 al 100...'
    );

    const [intentos, setIntentos] = useState(0);

    const [ganado, setGanado] = useState(false);


    const comprobar = (e) => {

        e.preventDefault();

        const numero = Number(intento);

        if (!numero || numero < 1 || numero > 100) {

            setMensaje('⚠️ Escribe un número entre 1 y 100.');
            return;
        }


        const nuevosIntentos = intentos + 1;

        setIntentos(nuevosIntentos);


        if (numero === numeroSecreto) {

            setMensaje(
                `🎉 ¡Correcto! Lo encontraste en ${nuevosIntentos} intentos.`
            );

            if (!ganado) {
                ganarXP();
                setGanado(true);
            }

            return;
        }


        if (numero < numeroSecreto) {

            setMensaje('📈 El número secreto es MAYOR.');

        } else {

            setMensaje('📉 El número secreto es MENOR.');

        }


        setIntento('');
    };


    const reiniciar = () => {

        setNumeroSecreto(generarNumero());
        setIntento('');
        setMensaje(
            'Estoy pensando en un número del 1 al 100...'
        );
        setIntentos(0);
        setGanado(false);

    };


    return (

        <div className={styles.juegoPantalla}>

            <div className={styles.juegoPanel}>

                <button
                    className={styles.btnVolverJuego}
                    onClick={onVolver}
                >
                    ← Volver a Minijuegos
                </button>


                <div className={styles.granIcono}>
                    🎯
                </div>


                <h1>
                    Adivina el Número
                </h1>


                <p>
                    Estoy pensando en un número entre <strong>1 y 100</strong>.
                </p>


                <div className={styles.intentos}>
                    Intentos: <strong>{intentos}</strong>
                </div>


                <div className={styles.mensajeJuego}>
                    {mensaje}
                </div>


                <form
                    onSubmit={comprobar}
                    className={styles.formNumero}
                >

                    <input
                        type="number"
                        min="1"
                        max="100"
                        value={intento}
                        onChange={(e) => setIntento(e.target.value)}
                        placeholder="Escribe un número"
                        disabled={ganado}
                    />

                    <button
                        type="submit"
                        className={styles.btnJugar}
                        disabled={ganado}
                    >
                        Comprobar
                    </button>

                </form>


                <button
                    className={styles.btnReiniciar}
                    onClick={reiniciar}
                >
                    🔄 Nuevo Juego
                </button>

            </div>

        </div>

    );
};


// ============================================================
// JUEGO 2 — MEMORIA DE CÓDIGO
// ============================================================

const JuegoMemoria = ({ onVolver, ganarXP }) => {

    // 14 parejas disponibles: cada ronda elige aleatoriamente 4, 5 o 6.
    const opcionesParejas = [
        { nombre: 'if', icono: '🔀' },
        { nombre: 'for', icono: '🔁' },
        { nombre: 'array', icono: '📦' },
        { nombre: 'function', icono: '⚙️' },
        { nombre: 'while', icono: '🔄' },
        { nombre: 'return', icono: '↩️' },
        { nombre: 'variable', icono: '📌' },
        { nombre: 'string', icono: '🔤' },
        { nombre: 'number', icono: '🔢' },
        { nombre: 'boolean', icono: '☑️' },
        { nombre: 'class', icono: '🏷️' },
        { nombre: 'object', icono: '🧰' },
        { nombre: 'import', icono: '📥' },
        { nombre: 'print', icono: '🖨️' }
    ];

    const crearCartas = () => {
        const cantidadParejas = [4, 5, 6][Math.floor(Math.random() * 3)];
        const parejasElegidas = [...opcionesParejas]
            .sort(() => Math.random() - 0.5)
            .slice(0, cantidadParejas);

        const cartasNuevas = parejasElegidas.flatMap((pareja, indice) => ([
            {
                id: `${indice}-a-${Math.random().toString(36).slice(2)}`,
                nombre: pareja.nombre,
                icono: pareja.icono,
                volteada: false,
                encontrada: false
            },
            {
                id: `${indice}-b-${Math.random().toString(36).slice(2)}`,
                nombre: pareja.nombre,
                icono: pareja.icono,
                volteada: false,
                encontrada: false
            }
        ]));

        return cartasNuevas.sort(() => Math.random() - 0.5);
    };

    const [cartas, setCartas] = useState(crearCartas);
    const [seleccionadas, setSeleccionadas] = useState([]);
    const [movimientos, setMovimientos] = useState(0);
    const [ganado, setGanado] = useState(false);

    useEffect(() => {
        if (seleccionadas.length !== 2) return;

        const [primera, segunda] = seleccionadas;
        setMovimientos(prev => prev + 1);

        if (primera.nombre === segunda.nombre && primera.id !== segunda.id) {
            const temporizador = setTimeout(() => {
                setCartas(prev =>
                    prev.map(carta =>
                        carta.nombre === primera.nombre
                            ? { ...carta, encontrada: true }
                            : carta
                    )
                );
                setSeleccionadas([]);
            }, 500);

            return () => clearTimeout(temporizador);
        }

        const temporizador = setTimeout(() => {
            setCartas(prev =>
                prev.map(carta =>
                    seleccionadas.some(s => s.id === carta.id)
                        ? { ...carta, volteada: false }
                        : carta
                )
            );
            setSeleccionadas([]);
        }, 800);

        return () => clearTimeout(temporizador);
    }, [seleccionadas]);

    useEffect(() => {
        if (cartas.length > 0 && cartas.every(carta => carta.encontrada) && !ganado) {
            ganarXP();
            setGanado(true);
        }
    }, [cartas, ganado, ganarXP]);

    const voltear = (id) => {
        if (seleccionadas.length >= 2 || ganado) return;

        const carta = cartas.find(c => c.id === id);
        if (!carta || carta.volteada || carta.encontrada) return;

        setCartas(prev =>
            prev.map(c => c.id === id ? { ...c, volteada: true } : c)
        );
        setSeleccionadas(prev => [...prev, carta]);
    };

    const reiniciar = () => {
        setCartas(crearCartas());
        setSeleccionadas([]);
        setMovimientos(0);
        setGanado(false);
    };

    const cantidadParejas = cartas.length / 2;

    return (
        <div className={styles.juegoPantalla}>
            <div className={styles.juegoPanel}>
                <button
                    className={styles.btnVolverJuego}
                    onClick={onVolver}
                >
                    ← Volver a Minijuegos
                </button>

                <div className={styles.granIcono}>🧩</div>

                <h1>Memoria de Código</h1>

                <p>
                    Encuentra todas las parejas de programación.
                </p>

                <div className={styles.intentos}>
                    Parejas: <strong>{cantidadParejas}</strong>
                    {' · '}
                    Movimientos: <strong>{movimientos}</strong>
                </div>

                <div
                    className={styles.memoriaGrid}
                    style={{
                        gridTemplateColumns: `repeat(${cantidadParejas <= 4 ? 4 : 4}, minmax(0, 1fr))`
                    }}
                >
                    {cartas.map(carta => (
                        <button
                            key={carta.id}
                            type="button"
                            className={`${styles.cartaMemoria} ${
                                carta.volteada || carta.encontrada
                                    ? styles.cartaVolteada
                                    : ''
                            }`}
                            onClick={() => voltear(carta.id)}
                            disabled={carta.encontrada || ganado}
                            aria-label={
                                carta.volteada || carta.encontrada
                                    ? `${carta.nombre}, ${carta.icono}`
                                    : 'Carta oculta'
                            }
                        >
                            {carta.volteada || carta.encontrada ? (
                                <>
                                    <span>{carta.icono}</span>
                                    <small>{carta.nombre}</small>
                                </>
                            ) : '?'}
                        </button>
                    ))}
                </div>

                {ganado && (
                    <div className={styles.mensajeGanador}>
                        🎉 ¡Completaste las {cantidadParejas} parejas! +75 XP
                    </div>
                )}

                <button
                    className={styles.btnReiniciar}
                    onClick={reiniciar}
                >
                    🔄 Nueva partida
                </button>
            </div>
        </div>
    );
};


// ============================================================
// JUEGO 3 — SECUENCIA LÓGICA
// ============================================================

const JuegoSecuencia = ({ onVolver, ganarXP }) => {

   
const generarSecuencia = () => {
    // Elige aleatoriamente una longitud de 4, 5 o 6 colores.
    const longitud = Math.floor(Math.random() * 3) + 4;

    return Array.from(
        { length: longitud },
        () => Math.floor(Math.random() * 4)
    );
};



    const [secuencia, setSecuencia] = useState(
        generarSecuencia()
    );

    const [respuesta, setRespuesta] = useState([]);

    const [mostrar, setMostrar] = useState(true);

    const [mensaje, setMensaje] = useState(
        'Memoriza la secuencia...'
    );

    const [ganado, setGanado] = useState(false);


    useEffect(() => {

        const tiempo = setTimeout(() => {

            setMostrar(false);
            setMensaje('Ahora repite la secuencia.');

        }, 2500);


        return () => clearTimeout(tiempo);

    }, [secuencia]);


    const colores = [
        '🔴',
        '🔵',
        '🟢',
        '🟡'
    ];


    const seleccionar = (numero) => {

        if (mostrar || ganado) {
            return;
        }


        const nuevaRespuesta = [
            ...respuesta,
            numero
        ];


        setRespuesta(nuevaRespuesta);


        const posicion =
            nuevaRespuesta.length - 1;


        if (
            nuevaRespuesta[posicion] !==
            secuencia[posicion]
        ) {

            setMensaje(
                '❌ Secuencia incorrecta. Inténtalo de nuevo.'
            );

            setTimeout(() => {

                reiniciar();

            }, 1000);

            return;

        }


        if (
            nuevaRespuesta.length ===
            secuencia.length
        ) {

            setMensaje(
                '🎉 ¡Excelente! Completaste la secuencia. +100 XP'
            );

            ganarXP();
            setGanado(true);

        }

    };


    const reiniciar = () => {

        const nueva = generarSecuencia();

        setSecuencia(nueva);
        setRespuesta([]);
        setMostrar(true);
        setMensaje('Memoriza la secuencia...');
        setGanado(false);

    };


    return (

        <div className={styles.juegoPantalla}>

            <div className={styles.juegoPanel}>

                <button
                    className={styles.btnVolverJuego}
                    onClick={onVolver}
                >
                    ← Volver a Minijuegos
                </button>


                <div className={styles.granIcono}>
                    🧠
                </div>


                <h1>
                    Secuencia Lógica
                </h1>


                <p>
                    {mensaje}
                </p>


                <div className={styles.secuenciaMostrar}>

                    {secuencia.map((numero, index) => (

                        <span
                            key={index}
                            className={
                                mostrar
                                    ? styles.secuenciaVisible
                                    : styles.secuenciaOculta
                            }
                        >
                   {mostrar ? colores[numero] : ''}                     
                         </span>

                    ))}

                </div>


                <div className={styles.botonesSecuencia}>

                    {colores.map((color, index) => (

                        <button
                            key={index}
                            className={styles.botonColor}
                            onClick={() => seleccionar(index)}
                            disabled={mostrar || ganado}
                        >
                            {color}
                        </button>

                    ))}

                </div>


                <div className={styles.progresoSecuencia}>

                    {respuesta.length} / {secuencia.length}

                </div>


                <button
                    className={styles.btnReiniciar}
                    onClick={reiniciar}
                >
                    🔄 Nueva Secuencia
                </button>

            </div>

        </div>

    );
};



// ============================================================
// JUEGO 4 — LABERINTO DEL GATITO
// ============================================================

// Biblioteca de 50 patrones. Cada patrón usa una semilla distinta para
// generar un recorrido nuevo y reproducible.
const TOTAL_PATRONES_LABERINTO = 50;
const PATRONES_LABERINTO = Array.from(
    { length: TOTAL_PATRONES_LABERINTO },
    (_, indice) => indice + 1
);

const CONFIGURACION_DIFICULTAD = [
    { nombre: 'Explorador', filas: 13, columnas: 13 },
    { nombre: 'Aventurero', filas: 19, columnas: 19 },
    { nombre: 'Maestro del laberinto', filas: 25, columnas: 25 }
];

// Generador pseudoaleatorio con semilla: el mismo patrón siempre produce
// el mismo laberinto, pero cada semilla crea una distribución diferente.
function crearAleatorio(semillaInicial) {
    let semilla = semillaInicial >>> 0;

    return () => {
        semilla = (semilla + 0x6D2B79F5) | 0;
        let valor = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
        valor ^= valor + Math.imul(valor ^ (valor >>> 7), 61 | valor);
        return ((valor ^ (valor >>> 14)) >>> 0) / 4294967296;
    };
}

function crearMapaLaberinto(numeroPatron, indiceNivel) {
    const dificultad = CONFIGURACION_DIFICULTAD[indiceNivel];
    const filas = dificultad.filas;
    const columnas = dificultad.columnas;
    const aleatorio = crearAleatorio(numeroPatron * 7919 + (indiceNivel + 1) * 104729);
    const celdas = Array.from(
        { length: filas },
        () => Array(columnas).fill('#')
    );

    const inicio = { fila: 1, columna: 1 };
    celdas[inicio.fila][inicio.columna] = '.';
    const pendientes = [inicio];
    const direcciones = [
        [-2, 0], [2, 0], [0, -2], [0, 2]
    ];

    // Recorrido aleatorio tipo backtracking: genera caminos conectados,
    // cruces y callejones sin salida sin crear rutas imposibles.
    while (pendientes.length > 0) {
        const actual = pendientes[pendientes.length - 1];
        const opciones = direcciones
            .map(([df, dc]) => ({
                fila: actual.fila + df,
                columna: actual.columna + dc,
                paredFila: actual.fila + df / 2,
                paredColumna: actual.columna + dc / 2
            }))
            .filter(posicion =>
                posicion.fila > 0 && posicion.fila < filas - 1 &&
                posicion.columna > 0 && posicion.columna < columnas - 1 &&
                celdas[posicion.fila][posicion.columna] === '#'
            );

        if (opciones.length === 0) {
            pendientes.pop();
            continue;
        }

        const siguiente = opciones[Math.floor(aleatorio() * opciones.length)];
        celdas[siguiente.paredFila][siguiente.paredColumna] = '.';
        celdas[siguiente.fila][siguiente.columna] = '.';
        pendientes.push({ fila: siguiente.fila, columna: siguiente.columna });
    }

    celdas[inicio.fila][inicio.columna] = 'S';
    celdas[filas - 2][columnas - 2] = 'G';

    return {
        nombre: `${dificultad.nombre} · Patrón ${numeroPatron}`,
        patron: numeroPatron,
        dificultad: dificultad.nombre,
        mapa: celdas.map(fila => fila.join(''))
    };
}

function mezclarPatrones() {
    const patrones = [...PATRONES_LABERINTO];

    for (let indice = patrones.length - 1; indice > 0; indice--) {
        const aleatorio = Math.floor(Math.random() * (indice + 1));
        [patrones[indice], patrones[aleatorio]] = [patrones[aleatorio], patrones[indice]];
    }

    // Tres patrones distintos por partida.
    return patrones.slice(0, CONFIGURACION_DIFICULTAD.length);
}

const JuegoLaberinto = ({ onVolver, ganarXP }) => {
    const [nivel, setNivel] = useState(0);
    const [patronesPartida, setPatronesPartida] = useState(() => mezclarPatrones());
    const [posicion, setPosicion] = useState({ fila: 1, columna: 1 });
    const [movimientos, setMovimientos] = useState(0);
    const [mensaje, setMensaje] = useState('¡Guía a Gatito hasta la salida!');
    const [nivelCompletado, setNivelCompletado] = useState(false);
    const [juegoCompletado, setJuegoCompletado] = useState(false);
    const [guardando, setGuardando] = useState(false);

    const mapa = crearMapaLaberinto(patronesPartida[nivel], nivel);
    const filas = mapa.mapa.length;
    const columnas = mapa.mapa[0].length;

    const mover = (df, dc) => {
        if (nivelCompletado || juegoCompletado || guardando) return;

        const nuevaFila = posicion.fila + df;
        const nuevaColumna = posicion.columna + dc;

        if (
            nuevaFila < 0 || nuevaFila >= filas ||
            nuevaColumna < 0 || nuevaColumna >= columnas ||
            mapa.mapa[nuevaFila][nuevaColumna] === '#'
        ) {
            setMensaje('🧱 ¡Hay una pared! Prueba otra dirección.');
            return;
        }

        setPosicion({ fila: nuevaFila, columna: nuevaColumna });
        setMovimientos(actual => actual + 1);

        if (mapa.mapa[nuevaFila][nuevaColumna] === 'G') {
            setNivelCompletado(true);

            if (nivel === CONFIGURACION_DIFICULTAD.length - 1) {
                setJuegoCompletado(true);
                setMensaje('🏆 ¡Increíble! Completaste los tres laberintos.');
                setGuardando(true);
                Promise.resolve(ganarXP())
                    .catch(error => console.error('Error al registrar el laberinto:', error))
                    .finally(() => setGuardando(false));
            } else {
                setMensaje('🎉 ¡Encontraste la salida! Avanza al siguiente laberinto.');
            }
        } else {
            setMensaje('¡Buen camino! Sigue buscando la salida.');
        }
    };

    const siguienteNivel = () => {
        const siguiente = nivel + 1;
        const mapaSiguiente = crearMapaLaberinto(patronesPartida[siguiente], siguiente).mapa;
        const inicio = mapaSiguiente.findIndex(fila => fila.includes('S'));
        setNivel(siguiente);
        setPosicion({
            fila: inicio,
            columna: mapaSiguiente[inicio].indexOf('S')
        });
        setMovimientos(0);
        setNivelCompletado(false);
        setMensaje('¡Nuevo laberinto! Encuentra la salida.');
    };

    const reiniciar = () => {
        setNivel(0);
        setPatronesPartida(mezclarPatrones());
        setPosicion({ fila: 1, columna: 1 });
        setMovimientos(0);
        setNivelCompletado(false);
        setJuegoCompletado(false);
        setGuardando(false);
        setMensaje('¡Guía a Gatito hasta la salida!');
    };

    return (
        <div className={styles.juegoPantalla}>
            <div className={`${styles.juegoPanel} ${styles.laberintoPanel}`}>
                <button
                    type="button"
                    className={styles.btnVolverJuego}
                    onClick={onVolver}
                >
                    ← Volver a Minijuegos
                </button>

                <div className={styles.granIcono}>🧭</div>
                <h1>Laberinto del Gatito</h1>
                <p className={styles.laberintoSubtitulo}>
                    Nivel {nivel + 1} de {CONFIGURACION_DIFICULTAD.length}: {mapa.nombre}
                </p>
                <p className={styles.laberintoMensaje} aria-live="polite">
                    {mensaje}
                </p>

                <div className={styles.laberintoProgreso}>
                    {CONFIGURACION_DIFICULTAD.map((item, indice) => (
                        <span
                            key={item.nombre}
                            className={`${styles.laberintoPunto} ${
                                indice < nivel || (indice === nivel && nivelCompletado)
                                    ? styles.laberintoPuntoActivo : ''
                            }`}
                            aria-label={`Nivel ${indice + 1}`}
                        >
                            {indice < nivel || (indice === nivel && nivelCompletado) ? '✓' : indice + 1}
                        </span>
                    ))}
                </div>

                <div
                    className={styles.laberintoTablero}
                    style={{ gridTemplateColumns: `repeat(${columnas}, minmax(0, 1fr))` }}
                    role="grid"
                    aria-label="Tablero del laberinto"
                >
                    {mapa.mapa.map((fila, filaIndex) =>
                        fila.split('').map((celda, columnaIndex) => {
                            const esJugador =
                                posicion.fila === filaIndex &&
                                posicion.columna === columnaIndex;

                            return (
                                <div
                                    key={`${filaIndex}-${columnaIndex}`}
                                    className={`${styles.laberintoCelda} ${
                                        celda === '#' ? styles.laberintoPared : styles.laberintoCamino
                                    }`}
                                    role="gridcell"
                                    style={{
                                        fontSize: columnas >= 25 ? '7px' : columnas >= 19 ? '9px' : '13px'
                                    }}
                                >
                                    {esJugador ? '🦎' : celda === 'G' ? '🏁' : ''}
                                </div>
                            );
                        })
                    )}
                </div>

                <div className={styles.laberintoLeyenda}>
                    <span>🐱 Gatito</span>
                    <span>🏁 Salida</span>
                    <span>⬛ Pared</span>
                </div>

                <div className={styles.laberintoControles}>
                    <button type="button" onClick={() => mover(-1, 0)} disabled={nivelCompletado || juegoCompletado || guardando} aria-label="Mover arriba">↑</button>
                    <div>
                        <button type="button" onClick={() => mover(0, -1)} disabled={nivelCompletado || juegoCompletado || guardando} aria-label="Mover a la izquierda">←</button>
                        <button type="button" onClick={() => mover(1, 0)} disabled={nivelCompletado || juegoCompletado || guardando} aria-label="Mover abajo">↓</button>
                        <button type="button" onClick={() => mover(0, 1)} disabled={nivelCompletado || juegoCompletado || guardando} aria-label="Mover a la derecha">→</button>
                    </div>
                </div>

                <div className={styles.laberintoEstadisticas}>
                    <span>👣 Movimientos: <strong>{movimientos}</strong></span>
                    <span>🏅 Recompensa: <strong>125 XP</strong></span>
                </div>

                {nivelCompletado && !juegoCompletado && (
                    <button type="button" className={styles.btnReiniciar} onClick={siguienteNivel}>
                        Siguiente nivel →
                    </button>
                )}

                {juegoCompletado && (
                    <div className={styles.laberintoFinal}>
                        <h2>¡Misión cumplida!</h2>
                        <p>
                            {guardando
                                ? 'Guardando tu recompensa...'
                                : 'Terminaste los tres laberintos. ¡Buen trabajo!'}
                        </p>
                        <button type="button" className={styles.btnReiniciar} onClick={reiniciar}>
                            🔄 Jugar con otros patrones
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};


export default VistaMinijuegos;