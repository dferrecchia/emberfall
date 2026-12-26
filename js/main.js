import { Game } from './core/Game.js?v=f30';

const canvas = document.getElementById('game');
const ui = {
  menu: document.getElementById('menu'),
  viewport: document.getElementById('viewport'),
  fade: document.getElementById('fade-layer'),
  hud: document.getElementById('hud'),
  intro: document.getElementById('intro'),
  storyCaption: document.getElementById('story-caption'),
  worldMap: document.getElementById('world-map'),
};

const game = new Game(canvas, ui);
game.init();
window.emberfall = game;
