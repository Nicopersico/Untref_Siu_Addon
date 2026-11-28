# language: es
Característica: Ordenar materias por año y cuatrimestre
  Como alumno
  Quiero que mis materias se muestren ordenadas por año y cuatrimestre
  Para visualizar mejor las materias de mi plan de estudios

  Antecedentes:
    Dado que el alumno inició sesión en SIU Guaraní
    Y se encuentra en Reportes
    Y accedió a Plan de estudios
    Y se encuentra en la sección de plan de estudios del endpoint "/grado/plan_estudio"

  Escenario: Ordenar las materias de un plan de estudios
    Dado que existe un plan de estudios con materias desordenadas
    Cuando el alumno consulta el plan de estudios
    Entonces las materias se muestran ordenadas por año ascendente
    Y dentro de cada año se ordenan por cuatrimestre ascendente
    Y dentro de cada cuatrimestre se ordenan alfabéticamente por nombre
    Y el ordenamiento no distingue mayúsculas, minúsculas ni tildes
    Y ninguna materia se pierde durante el ordenamiento

  Escenario: Ordenar materias sin modificar los acordeones existentes
    Dado que el plan de estudios contiene materias agrupadas en acordeones
    Cuando el alumno consulta el plan de estudios
    Entonces las materias se muestran ordenadas según los criterios establecidos
    Y se conservan los acordeones existentes
    Y se mantienen los nombres originales de los acordeones
    Y cada materia permanece en su agrupamiento correspondiente

  Escenario: Consultar un plan de estudios que ya está ordenado
    Dado que el plan de estudios tiene sus materias ordenadas según los criterios establecidos
    Cuando el alumno consulta el plan de estudios
    Entonces las materias mantienen su orden
    Y no se producen modificaciones en la estructura del plan

  Escenario: Consultar un plan de estudios sin materias
    Dado que el plan de estudios no contiene materias
    Cuando el alumno consulta el plan de estudios
    Entonces se muestra el plan sin materias
    Y no se producen errores
