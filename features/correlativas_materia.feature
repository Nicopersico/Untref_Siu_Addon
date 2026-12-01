# language: es
Característica: Visualización de correlativas por materia
  Como alumno
  Quiero consultar las materias correlativas de una materia desde el diagrama y ver cuáles ya aprobé
  Para saber qué requisitos me faltan para cursarla o rendirla sin esperar cargas repetidas

  Antecedentes:
    Dado que el alumno inició sesión en SIU Guaraní
    Y accedió a la página "/grado/plan_estudio"

  Escenario: Mostrar lista de materias correlativas al pasar el cursor sobre el botón de información
    Dado que la materia "Bases de Datos" tiene las siguientes correlativas:
      | codigo | nombre                      | estado    |
      | 001    | Algoritmos y Programación I | Pendiente |
      | 002    | Matemática Discreta         | Pendiente |
    Cuando el alumno pasa el cursor sobre el botón "i" de "Bases de Datos"
    Entonces se despliega un listado con las correlativas "Algoritmos y Programación I" y "Matemática Discreta"
    Y ninguna correlativa aparece tachada

  Escenario: Tachar las materias correlativas que ya se encuentran aprobadas
    Dado que la materia "Ingeniería de Software" tiene las siguientes correlativas:
      | codigo | nombre                      | estado    |
      | 001    | Algoritmos y Programación I | Aprobada  |
      | 003    | Bases de Datos              | Pendiente |
    Cuando el alumno pasa el cursor sobre el botón "i" de "Ingeniería de Software"
    Entonces se despliega el listado de correlativas
    Y la materia "Algoritmos y Programación I" se muestra tachada
    Y la materia "Bases de Datos" se muestra sin tachar

  Escenario: Reutilizar las correlativas almacenadas en caché al consultar nuevamente la misma materia
    Dado que el alumno ya consultó las correlativas de "Bases de Datos"
    Cuando vuelve a pasar el cursor sobre el botón "i" de "Bases de Datos"
    Entonces se muestra inmediatamente el listado de correlativas guardado en caché
    Y no se realiza una nueva petición al servidor

  Escenario: Materia sin correlativas definidas
    Dado que la materia "Álgebra" no tiene materias correlativas
    Cuando el alumno pasa el cursor sobre el botón "i" de "Álgebra"
    Entonces se muestra el mensaje "Sin correlativas"

  Escenario: Tachar las materias correlativas aprobadas por Equivalencia
    Dado que la materia "Ingeniería de Software" tiene las siguientes correlativas:
      | codigo | nombre                      | estado       |
      | 001    | Algoritmos y Programación I | Equivalencia |
      | 003    | Bases de Datos              | Pendiente    |
    Cuando el alumno pasa el cursor sobre el botón "i" de "Ingeniería de Software"
    Entonces se despliega el listado de correlativas
    Y la materia "Algoritmos y Programación I" se muestra tachada
    Y la materia "Bases de Datos" se muestra sin tachar