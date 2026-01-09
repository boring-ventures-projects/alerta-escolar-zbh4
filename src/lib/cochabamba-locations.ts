// Cochabamba provinces and municipalities data
export interface Municipality {
  id: string;
  name: string;
}

export interface Province {
  id: string;
  name: string;
  municipalities: Municipality[];
}

// Cochabamba provinces and municipalities
export const COCHABAMBA_PROVINCES: Province[] = [
  {
    id: "arani",
    name: "Arani",
    municipalities: [
      { id: "arani", name: "Arani" },
      { id: "vacas", name: "Vacas" },
    ],
  },
  {
    id: "arque",
    name: "Arque",
    municipalities: [
      { id: "arque", name: "Arque" },
      { id: "tacopaya", name: "Tacopaya" },
    ],
  },
  {
    id: "ayopaya",
    name: "Ayopaya",
    municipalities: [
      { id: "independencia", name: "Independencia" },
      { id: "morochata", name: "Morochata" },
      { id: "cocapata", name: "Cocapata" },
    ],
  },
  {
    id: "bolivar",
    name: "Bolívar",
    municipalities: [
      { id: "bolivar", name: "Bolívar" },
    ],
  },
  {
    id: "campero",
    name: "Campero",
    municipalities: [
      { id: "aiquile", name: "Aiquile" },
      { id: "pasorapa", name: "Pasorapa" },
      { id: "omereque", name: "Omereque" },
    ],
  },
  {
    id: "capinota",
    name: "Capinota",
    municipalities: [
      { id: "capinota", name: "Capinota" },
      { id: "santivañez", name: "Santiváñez" },
      { id: "sicaya", name: "Sicaya" },
    ],
  },
  {
    id: "carrasco",
    name: "Carrasco",
    municipalities: [
      { id: "totora", name: "Totora" },
      { id: "pojo", name: "Pojo" },
      { id: "pocona", name: "Pocona" },
      { id: "chimoré", name: "Chimoré" },
      { id: "puerto-villarroel", name: "Puerto Villarroel" },
      { id: "entre-rios", name: "Entre Ríos" },
    ],
  },
  {
    id: "cercado",
    name: "Cercado",
    municipalities: [
      { id: "cochabamba", name: "Cochabamba" },
    ],
  },
  {
    id: "chapare",
    name: "Chapare",
    municipalities: [
      { id: "sacaba", name: "Sacaba" },
      { id: "colomi", name: "Colomi" },
      { id: "villa-tunari", name: "Villa Tunari" },
    ],
  },
  {
    id: "esteban-arze",
    name: "Esteban Arze",
    municipalities: [
      { id: "tarata", name: "Tarata" },
      { id: "anzaldo", name: "Anzaldo" },
      { id: "arbieto", name: "Arbieto" },
      { id: "sacabamba", name: "Sacabamba" },
    ],
  },
  {
    id: "german-jordan",
    name: "Germán Jordán",
    municipalities: [
      { id: "cliza", name: "Cliza" },
      { id: "toco", name: "Toco" },
      { id: "tolata", name: "Tolata" },
    ],
  },
  {
    id: "mizque",
    name: "Mizque",
    municipalities: [
      { id: "mizque", name: "Mizque" },
      { id: "vila-vila", name: "Vila Vila" },
      { id: "alalay", name: "Alalay" },
    ],
  },
  {
    id: "punata",
    name: "Punata",
    municipalities: [
      { id: "punata", name: "Punata" },
      { id: "villa-rivero", name: "Villa Rivero" },
      { id: "san-benito", name: "San Benito" },
      { id: "tacachi", name: "Tacachi" },
      { id: "cuchumuela", name: "Cuchumuela" },
    ],
  },
  {
    id: "quillacollo",
    name: "Quillacollo",
    municipalities: [
      { id: "quillacollo", name: "Quillacollo" },
      { id: "sipe-sipe", name: "Sipe Sipe" },
      { id: "tiquipaya", name: "Tiquipaya" },
      { id: "vinto", name: "Vinto" },
      { id: "colcapirhua", name: "Colcapirhua" },
    ],
  },
  {
    id: "tapacari",
    name: "Tapacarí",
    municipalities: [
      { id: "tapacari", name: "Tapacarí" },
    ],
  },
  {
    id: "tiraque",
    name: "Tiraque",
    municipalities: [
      { id: "tiraque", name: "Tiraque" },
      { id: "shinahota", name: "Shinahota" },
    ],
  },
];

// Helper function to get municipalities by province
export function getMunicipalitiesByProvince(provinceId: string): Municipality[] {
  const province = COCHABAMBA_PROVINCES.find((p) => p.id === provinceId);
  return province?.municipalities || [];
}

// Helper function to get all provinces for dropdown
export function getAllProvinces(): { id: string; name: string }[] {
  return COCHABAMBA_PROVINCES.map((p) => ({ id: p.id, name: p.name }));
}