/* eslint-disable */
import { Impresora } from './nucleo.js';

class El extends Impresora {}
El.modelo = 'cerrada';
if (!customElements.get('impresora-cerrada')) customElements.define('impresora-cerrada', El);
