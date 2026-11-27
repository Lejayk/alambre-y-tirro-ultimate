# Sistema de Control de Mantenimiento de Vehículos

Aplicación web para administrar vehículos, mantenimientos y reparaciones, repuestos, cargas de combustible e historial de gastos.

## Alcance y tecnologías

- SPA implementada con HTML, CSS y JavaScript vanilla; sin frameworks ni Web Components.
- IndexedDB para los datos y LocalStorage únicamente para preferencias.
- Chart.js local para los gráficos del Resumen.
- Interfaz en español y persistencia de datos local en el navegador.
- La PWA es una mejora opcional.

El alcance funcional y las reglas de validación se basan en los requerimientos del proyecto. Las decisiones no especificadas se documentarán aquí a medida que se implemente la aplicación.

## Estado

Repositorio inicializado para comenzar el desarrollo. La aplicación y sus instrucciones de ejecución se añadirán junto con la primera implementación.

## Requerimientos principales

- Gestionar vehículos, servicios, repuestos y cargas de combustible.
- Consultar historial y un Resumen con gastos, rendimiento y gráficos.
- Exportar e importar respaldos JSON con validación e integridad referencial.
- Mantener los datos en IndexedDB; guardar solo preferencias en LocalStorage.
- Usar una interfaz accesible y adaptable a móviles.
