// Avatares del mismo gato programador en diferentes poses.
// Se conservan las claves xolotl-* porque ya pueden estar guardadas en perfiles.avatar_url.
import aprendiendo from '../assets/mascota/poses/gato-leyendo.png';
import bravo from '../assets/mascota/poses/gato-celebrando.png';
import excelente from '../assets/mascota/poses/gato-pulgar-arriba.png';
import explorando from '../assets/mascota/poses/gato-senalando.png';
import ganador from '../assets/mascota/poses/gato-celebrando.png';
import idea from '../assets/mascota/poses/gato-pensando.png';
import levantandoBloque from '../assets/mascota/poses/gato-senalando.png';
import logro from '../assets/mascota/poses/gato-celebrando.png';
import programando from '../assets/mascota/poses/gato-programando.png';
import saludando from '../assets/mascota/poses/gato-saludando.png';

export const AVATARES = [
    {id: 'xolotl-aprendiendo', nombre: 'Leyendo', src: aprendiendo},
    {id: 'xolotl-bravo', nombre: 'Celebrando', src: bravo},
    {id: 'xolotl-excelente', nombre: 'Pulgar arriba', src: excelente},
    {id: 'xolotl-explorando', nombre: 'Señalando', src: explorando},
    {id: 'xolotl-ganador', nombre: 'Ganador', src: ganador},
    {id: 'xolotl-idea', nombre: 'Pensando', src: idea},
    {id: 'xolotl-levantandobloque', nombre: 'Señalando', src: levantandoBloque},
    {id: 'xolotl-logro', nombre: 'Logro', src: logro},
    {id: 'xolotl-programando', nombre: 'Programando', src: programando},
    {id: 'xolotl-saludando', nombre: 'Saludando', src: saludando}
];

const AVATAR_POR_ID = AVATARES.reduce((mapa, a) => {
    mapa[a.id] = a;
    return mapa;
}, {});

const hashTexto = texto => Array.from(String(texto || '')).reduce(
    (acc, c) => ((acc * 31) + c.charCodeAt(0)) >>> 0,
    7
);

/** Avatar de un perfil: el que eligió, o uno estable derivado de su usuario. */
export const avatarDePerfil = (avatarUrl, semilla) => {
    if (avatarUrl && AVATAR_POR_ID[avatarUrl]) return AVATAR_POR_ID[avatarUrl];
    if (avatarUrl && /^https?:\/\//.test(avatarUrl)) {
        return {id: avatarUrl, nombre: 'Avatar', src: avatarUrl};
    }
    return AVATARES[hashTexto(semilla) % AVATARES.length];
};

export const EVENTO_AVATAR = 'blockids:avatar-actualizado';
