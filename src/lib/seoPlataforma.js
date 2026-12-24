// Identidad publica de Dico; solo se aplica a la landing (dico.grupodivianco.com).
export const SEO_PLATAFORMA = {
  titulo: 'Dico | Gestión para gastronomía, comercios y servicios',
  descripcion: 'Gestioná pedidos, stock, caja, equipo y resultados en Dico. Para gastronomía, comercios y servicios. Empezá con un diagnóstico breve, sin email.',
  url: 'https://dico.grupodivianco.com/',
  imagen: 'https://dico.grupodivianco.com/brand/og/dico.png?v=2',
  imagenAlt: 'Dico: tu tiempo vuelve a ser tuyo. Gestión para gastronomía, comercios y servicios.',
};

export const DATOS_ESTRUCTURADOS_PLATAFORMA = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'Organization', '@id': 'https://dico.grupodivianco.com/#organizacion', name: 'Grupo Divianco', url: SEO_PLATAFORMA.url, sameAs: ['https://www.instagram.com/grupodivianco/'], email: 'hola@divianco.app' },
    { '@type': 'WebSite', '@id': 'https://dico.grupodivianco.com/#sitio', name: 'Dico', url: SEO_PLATAFORMA.url, inLanguage: 'es-AR', publisher: { '@id': 'https://dico.grupodivianco.com/#organizacion' } },
    { '@type': 'SoftwareApplication', '@id': 'https://dico.grupodivianco.com/#dico', name: 'Dico', url: SEO_PLATAFORMA.url, description: SEO_PLATAFORMA.descripcion, applicationCategory: 'BusinessApplication', operatingSystem: 'Web', inLanguage: 'es-AR', image: SEO_PLATAFORMA.imagen, publisher: { '@id': 'https://dico.grupodivianco.com/#organizacion' }, sameAs: ['https://www.instagram.com/dico.arg/'] },
  ],
};
