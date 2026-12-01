# language: es
Característica: metricas_alumno
  Como alumno
  Quiero ver el resumen total de mis materias aprobadas (origen Examen) y regularizadas (origen Regularidad) con sus porcentajes, respetando los requisitos de cumplimiento de optativas
  Para conocer mi avance real en la carrera

  Antecedentes:
    Dado que el alumno ha iniciado sesión en el sistema

  Escenario: Informe total de avance de la carrera con materias aprobadas (Examen) y regularizadas (Regularidad)
    Dado que el plan de estudios tiene 4 materias obligatorias
    Y el accordion-group "Optativas Área A" tiene la regla de cumplimiento "Tener 1 actividades aprobadas" con 3 materias disponibles
    Y el accordion-group "Optativas Área B" tiene la regla de cumplimiento "Tener 1 actividades aprobadas" con 2 materias disponibles
    Y el alumno tiene 2 materias obligatorias con origen "Examen" y 1 materia obligatoria con origen "Regularidad"
    Y el alumno tiene 2 materias con origen "Examen" en "Optativas Área A"
    Y el alumno tiene 1 materia con origen "Regularidad" en "Optativas Área B"
    Cuando consulta sus métricas académicas
    Entonces el informe total muestra "APROBADAS: 3 de 6 (50%)"
    Y el informe total muestra "REGULARIZADAS: 2 (83.3%)"
    Y el listado detallado muestra las materias aprobadas y regularizadas correspondientes

  Esquema del escenario: Contabilizar materias optativas según la regla de cumplimiento del accordion-group
    Dado que el accordion-group "<grupo>" tiene la regla de cumplimiento "Tener <requeridas> actividades aprobadas"
    Y el alumno tiene <aprobadas_reales> materias con origen "Examen" y <regularizadas_reales> materias con origen "Regularidad" en "<grupo>"
    Cuando consulta sus métricas académicas
    Entonces el sistema contabiliza <aprobadas_contadas> materias aprobadas y <regularizadas_contadas> materias regularizadas para "<grupo>" en el conteo total
    Y el grupo "<grupo>" figura con estado de cumplimiento "<estado_cumplimiento>"

    Ejemplos:
      | grupo            | requeridas | aprobadas_reales | regularizadas_reales | aprobadas_contadas | regularizadas_contadas | estado_cumplimiento |
      | Optativas Área A | 1          | 2                | 0                    | 1                  | 0                      | Cumplido (1/1)      |
      | Optativas Área B | 2          | 3                | 0                    | 2                  | 0                      | Cumplido (2/2)      |
      | Optativas Área C | 2          | 1                | 1                    | 1                  | 1                      | En progreso (1/2)   |
      | Optativas Área D | 1          | 0                | 0                    | 0                  | 0                      | Pendiente (0/1)     |
      | Optativas Área E | 1          | 1                | 1                    | 1                  | 0                      | Cumplido (1/1)      |

  Escenario: Accordion-group sin regla de cumplimiento explícita en el plan
    Dado que el accordion-group "Actividades Extracurriculares" no tiene regla de cumplimiento definida
    Y el alumno tiene 2 materias con origen "Examen" y 0 materias con origen "Regularidad" en "Actividades Extracurriculares"
    Cuando consulta sus métricas académicas
    Entonces el sistema contabiliza 2 materias aprobadas en el conteo total

  Escenario: Informe total de avance de la carrera con materias aprobadas por Equivalencia
    Dado que el plan de estudios tiene 4 materias obligatorias
    Y el alumno tiene 2 materias obligatorias con origen "Equivalencia" y 1 materia obligatoria con origen "Regularidad"
    Cuando consulta sus métricas académicas
    Entonces el informe total muestra "APROBADAS: 2 de 4 (50%)"
    Y el informe total muestra "REGULARIZADAS: 1 (75%)"

  Escenario: Contabilizar materias optativas con origen Equivalencia según la regla de cumplimiento del accordion-group
    Dado que el accordion-group "Optativas Área A" tiene la regla de cumplimiento "Tener 1 actividades aprobadas"
    Y el alumno tiene 2 materias con origen "Equivalencia" y 0 materias con origen "Regularidad" en "Optativas Área A"
    Cuando consulta sus métricas académicas
    Entonces el sistema contabiliza 1 materias aprobadas y 0 materias regularizadas para "Optativas Área A" en el conteo total
    Y el grupo "Optativas Área A" figura con estado de cumplimiento "Cumplido (1/1)"