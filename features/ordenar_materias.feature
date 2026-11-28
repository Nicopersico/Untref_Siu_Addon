Feature: Ordenar materias por año y cuatrimestre
  Como alumno
  Quiero que mis materias se muestren ordenadas por año y cuatrimestre
  Para visualizar mejor las materias de mi plan de estudios

  Background:
    Given que el alumno inició sesión en SIU Guaraní
    And se encuentra en Reportes
    And accedió a Plan de estudios
    And se encuentra en la sección de plan de estudios del endpoint "/grado/plan_estudio"
    
  Scenario: Ordenar las materias de un plan de estudios
    Given que existe un plan de estudios con materias desordenadas
    When el alumno consulta el plan de estudios
    Then las materias se muestran ordenadas por año ascendente
    And dentro de cada año se ordenan por cuatrimestre ascendente
    And dentro de cada cuatrimestre se ordenan alfabéticamente por nombre
    And el ordenamiento no distingue mayúsculas, minúsculas ni tildes
    And ninguna materia se pierde durante el ordenamiento

  Scenario: Ordenar materias sin modificar los acordeones existentes
    Given que el plan de estudios contiene materias agrupadas en acordeones
    When el alumno consulta el plan de estudios
    Then las materias se muestran ordenadas según los criterios establecidos
    And se conservan los acordeones existentes
    And se mantienen los nombres originales de los acordeones
    And cada materia permanece en su agrupamiento correspondiente

  Scenario: Consultar un plan de estudios que ya está ordenado
    Given que el plan de estudios tiene sus materias ordenadas según los criterios establecidos
    When el alumno consulta el plan de estudios
    Then las materias mantienen su orden
    And no se producen modificaciones en la estructura del plan

  Scenario: Consultar un plan de estudios sin materias
    Given que el plan de estudios no contiene materias
    When el alumno consulta el plan de estudios
    Then se muestra el plan sin materias
    And no se producen errores
