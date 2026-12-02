// Catalogo base de marcas y modelos. Los selectores admiten valores fuera del catalogo.
const CATALOGO_MARCAS = [
  { nombre: 'Toyota', modelos: ['Corolla', 'Yaris', 'Hilux'] },
  { nombre: 'Chevrolet', modelos: ['Aveo', 'Malibu', 'Silverado'] },
  { nombre: 'Ford', modelos: ['Fiesta', 'Focus', 'Ranger'] },
  { nombre: 'Honda', modelos: ['Civic', 'Accord', 'CR-V'] },
  { nombre: 'Nissan', modelos: ['Versa', 'Sentra', 'Frontier'] },
  { nombre: 'Hyundai', modelos: ['Accent', 'Elantra', 'Tucson'] },
  { nombre: 'Kia', modelos: ['Rio', 'Cerato', 'Sportage'] },
  { nombre: 'Mazda', modelos: ['Mazda 2', 'Mazda 3', 'CX-5'] },
  { nombre: 'Volkswagen', modelos: ['Golf', 'Jetta', 'Tiguan'] }
];

function modelosDeMarca(marca) {
  const encontrada = CATALOGO_MARCAS.find(
    (item) => item.nombre.toLowerCase() === String(marca || '').trim().toLowerCase()
  );
  return encontrada ? encontrada.modelos : [];
}
