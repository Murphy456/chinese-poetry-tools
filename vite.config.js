import { firstPages } from './scripts/feihua-pages.mjs';
import { defineConfig } from 'vite';
import path from 'node:path';
export default defineConfig({
  plugins: [{
    name: 'feihua-first-pages',
    transformIndexHtml(html, ctx) {
      if (!ctx.filename.endsWith(path.join('feihua','index.html'))) return html;
      const data = firstPages(path.resolve('site/public/data'));
      return [{ tag:'script', attrs:{ type:'application/json', id:'first-pages' },
        children:JSON.stringify(data).replaceAll('<','\\u003c'), injectTo:'body-prepend' }];
    },
  }],
  build: { rolldownOptions: { input: {
    favorites: path.resolve('site/favorites/index.html'),
    guide: path.resolve('site/style-guide/index.html'),
    game: path.resolve('site/feihua/play/index.html'),
    author: path.resolve('site/author/index.html'),
    poem: path.resolve('site/poem/index.html'),
    search: path.resolve('site/search/index.html'),
    home: path.resolve('site/index.html'),
    naming: path.resolve('site/naming/index.html'),
    feihua: path.resolve('site/feihua/index.html'),
    about: path.resolve('site/about/index.html'),
  } } },
});
