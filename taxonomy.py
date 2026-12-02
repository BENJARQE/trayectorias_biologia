"""Presentation crosswalk for the approved consolidated economic taxonomy."""

SECTORS = (
    'Educación superior e investigación', 'Educación escolar y formación',
    'Conservación y servicios ambientales', 'Biotecnología, salud y laboratorios',
    'Industria, infraestructura y energía', 'Agroindustria y alimentos',
    'Servicios profesionales y empresariales', 'Tecnología e información',
    'Comercio y otros servicios', 'Administración pública y protección social',
    'No determinado',
)

CROSSWALK = {
    'Educación superior': 0, 'Investigación científica y desarrollo': 0,
    SECTORS[1]: 1, 'Conservación, cultura y organizaciones sociales': 2,
    'Servicios ambientales y consultoría técnica': 2,
    'Biotecnología, farmacéutica y diagnóstico': 3, 'Salud y servicios clínicos': 3,
    'Servicios de ensayo y análisis': 3, 'Industria, minería y energía': 4,
    SECTORS[5]: 5, 'Servicios empresariales y BPO': 6, 'Finanzas y seguros': 6,
    'Servicios jurídicos': 6, 'Servicios de consultoría técnica': 6,
    'Investigación económica y consultoría': 6, SECTORS[7]: 7,
    'Comercio': 8, 'Turismo, alojamiento y gastronomía': 8,
    'Transporte y logística': 8, 'Medios y comunicación': 8,
    'Administración pública': 9, 'Protección social y servicios comunitarios': 9,
    SECTORS[10]: 10,
}

OVERRIDES = {
    'clq': 4, 'colorquimica': 4, 'explanan s.a.': 4, 'sole': 4, 'doricolor s.a.s': 4,
    'core restores': 8, 'good lucky': 6, 'remote': 6, 'remote 2.1': 6,
    'remote reactivation': 6, 'r.c.j. services c.a.': 3, 'cidepro': 0,
    'civil society natural reserves registry': 2, 'consga sas': 2,
    'cosmo': 1, 'proyectos fik': 1, 'linnda': 7,
    'profesional independiente': 10, 'private company': 10,
}


def enrich_employer(name, original_sector, normalize):
    key = normalize(name)
    overridden = key in OVERRIDES
    category = SECTORS[OVERRIDES[key] if overridden else CROSSWALK[original_sector]]
    return {
        'economic_sector_original': original_sector,
        'economic_sector_consolidated': category,
        'employer_display': 'Remote' if key in {'remote', 'remote 2.1', 'remote reactivation'} else name,
        'taxonomy_basis': 'Reclasificación indicada por el equipo' if overridden else 'Correspondencia de categoría económica',
    }
