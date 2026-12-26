/* ═══════════════════════════════════════════════════════════
   Bibliothèques lourdes chargées seulement quand on s'en sert
   (graphiques, Excel) : l'appli s'ouvre sans les attendre.
   L'empreinte (integrity) refuse un fichier modifié sur le serveur d'origine.
   ═══════════════════════════════════════════════════════════ */
const LIBS = {
  chart: {
    url: "https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js",
    sri: "sha384-e6nUZLBkQ86NJ6TVVKAeSaK8jWa3NhkYWZFomE39AvDbQWeie9PlQqM3pmYW5d1g",
    ready: () => window.Chart
  },
  xlsx: {
    url: "https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js",
    sri: "sha384-EnyY0/GSHQGSxSgMwaIPzSESbqoOLSexfnSMN2AP+39Ckmn92stwABZynq1JyzdT",
    ready: () => window.XLSX
  }
};
const loading = {};

/** Charge une bibliothèque une seule fois ; la promesse échoue sans réseau */
export function loadLib(name) {
  const lib = LIBS[name];
  if (lib.ready()) return Promise.resolve(lib.ready());
  if (!loading[name]) {
    loading[name] = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = lib.url;
      script.async = true;
      if (/^https:/.test(lib.url)) { script.crossOrigin = "anonymous"; script.integrity = lib.sri; }
      script.onload = () => (lib.ready() ? resolve(lib.ready()) : reject(new Error(name)));
      script.onerror = () => { delete loading[name]; script.remove(); reject(new Error(name)); };
      document.head.appendChild(script);
    });
  }
  return loading[name];
}

/** Relance un dessin quand la bibliothèque est là (sans réseau : rien, le reste de la page marche) */
export const whenLib = (name, fn) => { loadLib(name).then(fn, () => {}); };
