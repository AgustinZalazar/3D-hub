/* eslint-disable */
import { Impresora } from './nucleo.js';

class El extends Impresora {}
El.modelo = 'abierta';
if (!customElements.get('impresora-abierta')) customElements.define('impresora-abierta', El);
