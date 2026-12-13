import { installRadioKeys } from './lib/radiokeys.js';
import { render } from 'preact';
import { App } from './app.jsx';
import './styles.css';

installRadioKeys();
render(<App />, document.getElementById('app'));
