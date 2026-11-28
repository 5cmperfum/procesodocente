
const courseModal = document.getElementById("course-modal");
const courseForm = document.getElementById("course-form");
const courseList = document.getElementById("course-list");
const formMessage = document.getElementById("form-message");
const coursesMessage = document.getElementById("courses-message");
const saveCourse = document.getElementById("save-course");

const allowedColors = [
    "#0B2240",
    "#762F3D",
    "#9AAEBE",
    "#356859",
    "#62548C"
];

let selectedColor = "#0B2240";
let editingCourseId = null;
let savingCourse = false;
let deletingCourse = false;

// SELECCIONAR COLOR

function selectColor(color) {

    selectedColor = allowedColors.includes(color)
        ? color
        : "#0B2240";

    document.querySelectorAll(".color-option")
        .forEach(button => {

            const selected =
                button.dataset.color === selectedColor;

            button.classList.toggle("selected", selected);

            button.setAttribute(
                "aria-pressed",
                String(selected)
            );

        });

}

document.querySelectorAll(".color-option")
    .forEach(button => {

        button.addEventListener("click", () => {
            selectColor(button.dataset.color);
        });

    });

// ABRIR FORMULARIO

function openCourseModal(course = null) {

    if (
        savingCourse ||
        deletingCourse ||
        courseModal.open
    ) return;

    courseForm.reset();
    formMessage.textContent = "";

    editingCourseId = course ? course.id : null;

    document.getElementById("modal-title").textContent =
        course ? "Editar curso" : "Crear nuevo curso";

    saveCourse.textContent =
        course ? "Guardar cambios" : "Crear curso";

    document.getElementById("course-name").value =
        course ? course.name : "";

    document.getElementById("course-subject").value =
        course ? course.subject : "";

    document.getElementById("course-year").value =
        course ? course.year : new Date().getFullYear();

    selectColor(course ? course.color : "#0B2240");

    courseModal.showModal();

}

function closeCourseModal() {

    if (!savingCourse) {
        courseModal.close();
    }

}

document.getElementById("new-course")
    .addEventListener("click", () => openCourseModal());

document.getElementById("close-modal")
    .addEventListener("click", closeCourseModal);

document.getElementById("cancel-modal")
    .addEventListener("click", closeCourseModal);

courseModal.addEventListener("cancel", event => {

    if (savingCourse) {
        event.preventDefault();
    }

});

// GUARDAR CURSO ANUAL

courseForm.addEventListener("submit", async event => {

    event.preventDefault();

    if (savingCourse || deletingCourse) return;

    const courseData = {

        name: document.getElementById("course-name")
            .value.trim(),

        subject: document.getElementById("course-subject")
            .value.trim(),

        year: Number(
            document.getElementById("course-year").value
        ),

        color: selectedColor

    };

    if (!courseData.name || !courseData.subject) {

        formMessage.textContent =
            "Completa todos los campos obligatorios.";

        return;

    }

    if (
        !Number.isInteger(courseData.year) ||
        courseData.year < 2000 ||
        courseData.year > 2100
    ) {

        formMessage.textContent =
            "Ingresa un año escolar válido.";

        return;

    }

    savingCourse = true;
    saveCourse.disabled = true;
    saveCourse.textContent = "Guardando...";
    formMessage.textContent = "";

    try {

        let result;

        if (editingCourseId) {

            result = await supabaseClient
                .from("courses")
                .update(courseData)
                .eq("id", editingCourseId)
                .select("id")
                .single();

        } else {

            result = await supabaseClient
                .from("courses")
                .insert(courseData)
                .select("id")
                .single();

        }

        if (result.error) {
            throw result.error;
        }

        courseModal.close();

        await loadCourses();

    } catch (error) {

        console.error(error);

        formMessage.textContent =
            "No se pudo guardar el curso. Intenta nuevamente.";

    } finally {

        savingCourse = false;
        saveCourse.disabled = false;

        saveCourse.textContent = editingCourseId
            ? "Guardar cambios"
            : "Crear curso";

    }

});

// CREAR ELEMENTOS

function createElement(tag, className, text) {

    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== undefined) {
        element.textContent = text;
    }

    return element;

}

// ELIMINAR CURSO CON CONFIRMACIÓN

async function deleteCourse(course, button) {

    if (deletingCourse || savingCourse) return;

    const confirmed = window.confirm(

        "¿Estás seguro de que deseas eliminar este curso?\n\n" +

        course.name + " - " + course.subject + "\n" +
        "Año escolar: " + course.year + "\n\n" +

        "Se eliminarán permanentemente:\n" +
        "- Todos los estudiantes.\n" +
        "- Las actividades de los tres trimestres.\n" +
        "- Todos los puntajes y calificaciones.\n\n" +

        "Esta acción no se puede deshacer."

    );

    if (!confirmed) return;

    deletingCourse = true;

    button.disabled = true;
    button.textContent = "Eliminando...";

    coursesMessage.textContent = "";

    try {

        const { data, error } = await supabaseClient
            .from("courses")
            .delete()
            .eq("id", course.id)
            .select("id")
            .single();

        if (error) {
            throw error;
        }

        if (!data || data.id !== course.id) {

            throw new Error(
                "No se pudo confirmar la eliminación."
            );

        }

        const refreshed = await loadCourses();

        coursesMessage.textContent = refreshed
            ? "Curso eliminado correctamente."
            : "Curso eliminado. Recarga la página para actualizar la lista.";

    } catch (error) {

        console.error(error);

        coursesMessage.textContent =
            "No se pudo confirmar la eliminación. Recarga la página antes de volver a intentarlo.";

    } finally {

        deletingCourse = false;

        button.disabled = false;
        button.textContent = "Eliminar";

    }

}

// CREAR TARJETA DEL CURSO

function createCourseCard(course) {

    const card = createElement("article", "course-card");

    const header = createElement(
        "div", "course-card-header"
    );

    const color = allowedColors.includes(course.color)
        ? course.color
        : "#0B2240";

    header.style.background = color;

    if (color === "#9AAEBE") {
        header.style.color = "#0B2240";
    }

    header.append(
        createElement("h3", "", course.name),
        createElement("p", "", course.subject)
    );

    const body = createElement("div", "course-card-body");

    const period = createElement(
        "p",
        "course-period",
        "Año escolar " + course.year
    );

    const information = createElement(
        "div", "course-information"
    );

    const students = course.students?.[0]?.count ?? 0;
    const activities = course.activities?.[0]?.count ?? 0;

    information.append(
        createElement("span", "", students + " estudiantes"),
        createElement("span", "", activities + " actividades")
    );

    const actions = createElement("div", "course-actions");

    // BOTÓN VER CURSO

    const openButton = createElement(
        "button", "primary-button", "Ver curso"
    );

    openButton.addEventListener("click", () => {

        if (deletingCourse) return;

        window.location.href =
            "course.html?id=" + encodeURIComponent(course.id);

    });

    // BOTÓN EDITAR CURSO

    const editButton = createElement(
        "button", "secondary-button", "Editar"
    );

    editButton.addEventListener("click", () => {

        openCourseModal(course);

    });

    // BOTÓN ELIMINAR CURSO

    const deleteButton = createElement(
        "button", "delete-course-button", "Eliminar"
    );

    deleteButton.addEventListener("click", () => {

        deleteCourse(course, deleteButton);

    });

    actions.append(
        openButton,
        editButton,
        deleteButton
    );

    body.append(period, information, actions);
    card.append(header, body);

    return card;

}

// CARGAR CURSOS DESDE SUPABASE

async function loadCourses() {

    coursesMessage.textContent = "Cargando cursos...";

    document.getElementById("empty-courses").hidden = true;

    try {

        const [coursesResult, studentsResult, activitiesResult] =
            await Promise.all([

                supabaseClient
                    .from("courses")
                    .select("*, students(count), activities(count)")
                    .order("created_at", { ascending: false }),

                supabaseClient
                    .from("students")
                    .select("id", { count: "exact", head: true }),

                supabaseClient
                    .from("activities")
                    .select("id", { count: "exact", head: true })

            ]);

        if (coursesResult.error) throw coursesResult.error;
        if (studentsResult.error) throw studentsResult.error;
        if (activitiesResult.error) throw activitiesResult.error;

        const courses = coursesResult.data || [];

        courseList.replaceChildren();

        courses.forEach(course => {

            courseList.appendChild(
                createCourseCard(course)
            );

        });

        document.getElementById("empty-courses").hidden =
            courses.length !== 0;

        document.getElementById("courses-count").textContent =
            courses.length;

        document.getElementById("students-count").textContent =
            studentsResult.count ?? 0;

        document.getElementById("activities-count").textContent =
            activitiesResult.count ?? 0;

        coursesMessage.textContent = "";

        return true;

    } catch (error) {

        console.error(error);

        coursesMessage.textContent =
            "No se pudieron cargar los cursos. Recarga la página.";

        return false;

    }

}
