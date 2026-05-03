# 1: meta-prompting to set up a proper info for AIs
Instructions
You are an expert in prompt engineering.
Given the following prompt, prepare it using best-practice structure (role, objective, etc.) and formatting to achieve a precise and comprehensive result. Stick strictly to the requested objective by carefully analyzing what is asked in the original prompt.Make it in md so it's easier to copy-paste.

Original Prompt:
I have just initialised speckit. And I need to create the constitution.md for this project. And I would also like to create an AGENTS.md. Here is some info:
This will be an ATS project (Applicant Tracking System).
In the future, it will end up being able to: create jobs, ppublish jobs on boards, websites, social mediaet., receive job applications, review applications, condduct online tests, schedule interviews and select applicants. Take into account that this is the long term goal. we will go step by step.

Make sure you don't repeat info in any files and put every thing where it's best located.

Ask me anything you need to know to provide the best result possible

In the @file:README.md you can find some info about the tech stack used




# 2: meta-prompting para crear los 3 tickets de trabajo
Estoy trabajando en un proyecto de un curso de AI para desarrolladores y tenemos un proyecto scafolding en el cual tenemos que empezar a trabajar con las 3 primeras tareas. 

Rol: expert in prompt engineering
Objetivo: dame 3 prompts en inglés para definir los 3 tickets de trabajo y usarlos como input para el asistente de código.

Esta es la historia de usuario que hay que trabajar:

Añadir Candidato al Sistema
Como reclutador,
Quiero tener la capacidad de añadir candidatos al sistema ATS,
Para que pueda gestionar sus datos y procesos de selección de manera eficiente.

Criterios de Aceptación:

Accesibilidad de la función: Debe haber un botón o enlace claramente visible para añadir un nuevo candidato desde la página principal del dashboard del reclutador.

Formulario de ingreso de datos: Al seleccionar la opción de añadir candidato, se debe presentar un formulario que incluya los campos necesarios para capturar la información del candidato como nombre, apellido, correo electrónico, teléfono, dirección, educación y experiencia laboral.

Validación de datos: El formulario debe validar los datos ingresados para asegurar que son completos y correctos. Por ejemplo, el correo electrónico debe tener un formato válido y los campos obligatorios no deben estar vacíos.

Carga de documentos: El reclutador debe tener la opción de cargar el CV del candidato en formato PDF o DOCX.

Confirmación de añadido: Una vez completado el formulario y enviada la información, debe aparecer un mensaje de confirmación indicando que el candidato ha sido añadido exitosamente al sistema.

Errores y manejo de excepciones: En caso de error (por ejemplo, fallo en la conexión con el servidor), el sistema debe mostrar un mensaje adecuado al usuario para informarle del problema.

Accesibilidad y compatibilidad: La funcionalidad debe ser accesible y compatible con diferentes dispositivos y navegadores web.

Notas:

La interfaz debe ser intuitiva y fácil de usar para minimizar el tiempo de entrenamiento necesario para los nuevos reclutadores.

Considerar la posibilidad de integrar funcionalidades de autocompletado para los campos de educación y experiencia laboral, basados en datos preexistentes en el sistema.

Tareas Técnicas:

Implementar la interfaz de usuario para el formulario de añadir candidato.

Desarrollar el backend necesario para procesar la información ingresada en el formulario.

Asegurar la seguridad y privacidad de los datos del candidato.

Como ves, hay 3 tareas técnicas necesarias: desarrollar el backend, el frontend y la base de datos. Dado que no hay nada aún en el proyecto base, requerirá tareas extra como crear el modelo de datos, lanzar la migración en PostgreSQL, etc. 


# 3: meta-prompting para mejorar la UX, añadir la home y mejorar cositas
Instructions
You are an expert in prompt engineering.
Given the following prompt, prepare it using best-practice structure (role, objective, etc.) and formatting to achieve a precise and comprehensive result. Stick strictly to the requested objective by carefully analyzing what is asked in the original prompt.Make it in md so it's easier to copy-paste.

Original Prompt:
Now everything is running as expected. Now I want to add a homepage that has ATS as a big title. Thenn a smaller title that says Candidates and has a list of the candidates, ordered with the newest on the top, that we already have showing name+last name, email, phone, education and experience. This last 2 maybe they can be in a collapsable or something similar for better UX.

Then I want to have a button that says Add Candidate and takes me to the actual page. When the candidate is submited successfully, send me back to the home and show me a small success snackbar in the top right corner with a success message and color green. If the submit fails, stay in the same page and show me a snackbar with an error message and color red. Both snackbars should appear and disappear with an animation and last 3 seconds.