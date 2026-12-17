import React, { useState } from 'react';
import PropTypes from 'prop-types';
import Navbar from '../landing/Navbar.jsx';
import Footer from '../landing/Footer.jsx';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import styles from './Donaciones.css';

const CANTIDADES = [50, 100, 200, 500, 1000];

const rutaDashboard = (rol) => {
    switch (rol) {
        case 'superadmin':
        case 'admin_escuela':
            return '/admin';
        case 'profesor':
            return '/profesor';
        case 'alumno':
            return '/alumno';
        default:
            return '/login';
    }
};

const Donaciones = ({ session, rolPerfil }) => {
    useDocumentTitle('Donaciones');

    const [cantidad, setCantidad] = useState(100);
    const [otraCantidad, setOtraCantidad] = useState('');

    const cantidadFinal = otraCantidad !== ''
        ? Number(otraCantidad)
        : cantidad;

    const urlDashboard = session
        ? rutaDashboard(rolPerfil)
        : '/registro';

    const seleccionarCantidad = (valor) => {
        setCantidad(valor);
        setOtraCantidad('');
    };

    const formatoMoneda = (valor) =>
        new Intl.NumberFormat('es-MX', {
            style: 'currency',
            currency: 'MXN',
            maximumFractionDigits: 2
        }).format(valor);

    return (
        <div className={styles.donaciones}>
            <Navbar urlDashboard={urlDashboard} />

            <main>
                {/* PORTADA */}
                <section className={styles.hero}>
                    <div className={styles.heroContenido}>
                        <span className={styles.etiqueta}>
                            <span>♥</span> APOYA A BLOCKIDS
                        </span>

                        <h1>
                            Ayúdanos a construir
                            <span> un futuro lleno de posibilidades.</span>
                        </h1>

                        <p>
                            Tu apoyo contribuye al crecimiento de BLOCKIDS
                            y a nuestra misión de acercar el aprendizaje
                            de programación a más niños.
                        </p>

                        <a href="#donar" className={styles.botonPrincipal}>
                            Quiero donar <span>→</span>
                        </a>
                    </div>

                    <div className={styles.heroDecoracion}>
                        <div className={styles.corazon}>♥</div>
                        <div className={styles.circulo}>
                            <span>BLOCKIDS</span>
                            <strong>💜</strong>
                            <small>Gracias por apoyar</small>
                        </div>
                        <span className={styles.estrella}>✦</span>
                    </div>
                </section>

                {/* MOTIVO DE DONACIÓN */}
                <section className={styles.motivo}>
                    <div className={styles.contenedor}>
                        <h2>Tu apoyo puede marcar la diferencia</h2>
                        <p>
                            Cada aportación representa una oportunidad
                            para seguir desarrollando herramientas
                            educativas y fortalecer el proyecto BLOCKIDS.
                        </p>

                        <div className={styles.beneficios}>
                            <article className={styles.beneficio}>
                                <span>💻</span>
                                <h3>Desarrollo tecnológico</h3>
                                <p>
                                    Apoyar la mejora y mantenimiento
                                    de la plataforma.
                                </p>
                            </article>

                            <article className={styles.beneficio}>
                                <span>📚</span>
                                <h3>Recursos educativos</h3>
                                <p>
                                    Contribuir a la creación de
                                    experiencias de aprendizaje.
                                </p>
                            </article>

                            <article className={styles.beneficio}>
                                <span>🚀</span>
                                <h3>Crecimiento de BLOCKIDS</h3>
                                <p>
                                    Ayudar a que el proyecto continúe
                                    evolucionando.
                                </p>
                            </article>
                        </div>
                    </div>
                </section>

                {/* SECCIÓN DE DONACIÓN */}
                <section id="donar" className={styles.donarSection}>
                    <div className={styles.donarContenedor}>
                        <div className={styles.donarTexto}>
                            <span className={styles.etiqueta}>
                                TU CONTRIBUCIÓN
                            </span>

                            <h2>Elige cuánto deseas donar</h2>

                            <p>
                                No existe una cantidad obligatoria.
                                Cualquier aportación voluntaria es bienvenida.
                            </p>

                            <div className={styles.cantidades}>
                                {CANTIDADES.map((valor) => (
                                    <button
                                        key={valor}
                                        type="button"
                                        className={
                                            cantidad === valor &&
                                            otraCantidad === ''
                                                ? styles.cantidadActiva
                                                : styles.cantidad
                                        }
                                        onClick={() => seleccionarCantidad(valor)}
                                    >
                                        {formatoMoneda(valor)}
                                    </button>
                                ))}
                            </div>

                            <label className={styles.labelCantidad}>
                                O escribe otra cantidad (MXN)
                            </label>

                            <div className={styles.inputCantidad}>
                                <span>$</span>
                                <input
                                    type="number"
                                    min="1"
                                    step="0.01"
                                    placeholder="Otra cantidad"
                                    value={otraCantidad}
                                    onChange={(e) => {
                                        setOtraCantidad(e.target.value);
                                    }}
                                />
                            </div>

                            <div className={styles.resumen}>
                                <span>Tu donación:</span>
                                <strong>
                                    {formatoMoneda(
                                        Number.isFinite(cantidadFinal) &&
                                        cantidadFinal > 0
                                            ? cantidadFinal
                                            : 0
                                    )}
                                </strong>
                            </div>
                        </div>

                        {/* TRANSFERENCIA */}
                        <div className={styles.transferencia}>
                            <div className={styles.transferenciaIcono}>
                                🏦
                            </div>

                            <h3>Donación por transferencia bancaria</h3>

                            <p>
                                Selecciona tu aportación y realiza tu
                                transferencia a la cuenta oficial de BLOCKIDS.
                            </p>

                            <div className={styles.aviso}>
                                <span>ℹ️</span>
                                <div>
                                    <strong>Datos bancarios próximamente</strong>
                                    <p>
                                        Estamos preparando la información
                                        bancaria oficial para recibir
                                        donaciones de forma segura.
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                className={styles.botonDonar}
                                disabled
                            >
                                Datos de transferencia no disponibles
                            </button>

                            <small>
                                No realices transferencias hasta que
                                se publiquen los datos bancarios oficiales.
                            </small>
                        </div>
                    </div>
                </section>

                {/* AGRADECIMIENTO */}
                <section className={styles.gracias}>
                    <span>💜</span>
                    <h2>¡Gracias por creer en BLOCKIDS!</h2>
                    <p>
                        Juntos podemos impulsar nuevas ideas,
                        creatividad y oportunidades de aprendizaje.
                    </p>
                </section>
            </main>

            <Footer />
        </div>
    );
};

Donaciones.propTypes = {
    session: PropTypes.object,
    rolPerfil: PropTypes.string
};

export default Donaciones;
