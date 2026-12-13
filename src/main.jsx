import { installRadioKeys } from './lib/radiokeys.js';
import { render } from 'preact';
import { App } from './app.jsx';
import { lang } from './i18n/index.js';
import './styles.css';

// El idioma del documento sigue al de la interfaz (lectores de pantalla, separación silábica, comillas).
document.documentElement.lang = lang;
installRadioKeys();
render(<App />, document.getElementById('app'));
