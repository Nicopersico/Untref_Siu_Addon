# language: es
Característica: Diagrama horizontal de materias
  Como alumno
  Quiero visualizar mis materias agrupadas horizontalmente por año
  y subdivididas horizontalmente por cuatrimestre
  Para identificar fácilmente cómo se distribuyen
  las materias a lo largo de mi carrera

  Antecedentes:
    Dado que el alumno inició sesión en SIU Guaraní
    Y accedió a la página "/grado/plan_estudio"

  Escenario: Visualizar los años horizontalmente
    Dado que el plan de estudios contiene materias de diferentes años
    Cuando el alumno consulta el diagrama de materias
    Entonces los años se muestran distribuidos horizontalmente
    Y se ordenan de izquierda a derecha en orden ascendente

  Escenario: Visualizar los cuatrimestres horizontalmente dentro de cada año
    Dado que el plan de estudios contiene materias de diferentes cuatrimestres
    Cuando el alumno consulta el diagrama de materias
    Entonces cada año contiene sus correspondientes subgrupos de cuatrimestres
    Y los cuatrimestres se muestran uno al lado del otro
    Y se ordenan de izquierda a derecha en orden ascendente
    Y cada materia se muestra dentro de su año y cuatrimestre correspondiente

  Escenario: Mantener la integridad de las materias
    Dado que el plan de estudios contiene materias distribuidas en diferentes años y cuatrimestres
    Cuando se genera el diagrama de materias
    Entonces todas las materias se encuentran representadas
    Y ninguna materia aparece en un agrupamiento incorrecto

  Escenario: Visualizar un plan de estudios sin materias
    Dado que el plan de estudios no contiene materias
    Cuando el alumno consulta el diagrama de materias
    Entonces se muestra el diagrama sin materias
    Y no se producen errores

  Escenario: Agrupar las materias electivas por separado
    Dado que el plan de estudios contiene materias electivas
    Cuando el alumno consulta el diagrama de materias
    Entonces las materias electivas se muestran en un grupo independiente
    Y no se mezclan con las materias agrupadas por año y cuatrimestre

  Escenario: Agrupar las materias optativas por separado
    Dado que el plan de estudios contiene materias optativas
    Cuando el alumno consulta el diagrama de materias
    Entonces las materias optativas se muestran en un grupo independiente
    Y no se mezclan con las materias agrupadas por año y cuatrimestre

  Escenario: Precargar las materias de otros grupos antes de generar el diagrama
    Dado que el plan de estudios contiene grupos de materias cuyas actividades aún no fueron desplegadas
    Cuando el alumno consulta el diagrama de materias
    Entonces se precargan las materias de todos los grupos antes de construir el diagrama
    Y cada grupo independiente muestra sus materias completas en el diagrama