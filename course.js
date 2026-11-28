
const courseId = new URLSearchParams(
    window.location.search
).get("id");

const $ = id => document.getElementById(id);

let currentCourse = null;
let currentTrimester = 1;
let currentTab = "students";
let students = [];
let editingStudentId = null;
let savingStudent = false;
let importingStudents = false;
let requestVersion = 0;

// CREAR ELEMENTOS

function element(tag, text, className) {

    const node = document.createElement(tag);

    if (text !== undefined) {
        node.textContent = text;
    }

    if (className) {
        node.className = className;
    }

    return node;

}

// COMPROBAR SESIÓN Y CARGAR CURSO

async function initializeCourse() {

    try {

        const { data, error } =
            await supabaseClient.auth.getUser();

        if (error || !data.user) {

            window.location.replace("index.html");
            return;

        }

        if (!courseId) {
            throw new Error("No se encontró el curso.");
        }

        const result = await supabaseClient
            .from("courses")
            .select("*")
            .eq("id", courseId)
            .single();

        if (result.error) {
            throw result.error;
        }

        currentCourse = result.data;

        $("course-title").textContent =
            currentCourse.name;

        $("course-subject").textContent =
            currentCourse.subject;

        $("course-period").textContent =
            "Año escolar " + currentCourse.year;

        const colors = [
            "#0B2240",
            "#762F3D",
            "#9AAEBE",
            "#356859",
            "#62548C"
        ];

        const color = colors.includes(currentCourse.color)
            ? currentCourse.color
            : "#0B2240";

        $("course-banner").style.background = color;

        if (color === "#9AAEBE") {
            $("course-banner").style.color = "#0B2240";
        }

        $("loading").hidden = true;
        $("course-app").hidden = false;

        await loadStudents();
        await loadTrimester();

    } catch (error) {

        console.error(error);

        $("loading").textContent =
            "No se pudo cargar el curso.";

        const link = element(
            "a", " Volver al panel principal"
        );

        link.href = "dashboard.html";

        $("loading").appendChild(link);

    }

}

// CAMBIAR TRIMESTRE

document.querySelectorAll(".trimester-button")
    .forEach(button => {

        button.addEventListener("click", async () => {

            currentTrimester =
                Number(button.dataset.trimester);

            document.querySelectorAll(".trimester-button")
                .forEach(item => {

                    const active =
                        Number(item.dataset.trimester) ===
                        currentTrimester;

                    item.classList.toggle("active", active);

                    item.setAttribute(
                        "aria-pressed", String(active)
                    );

                });

            await loadTrimester();

        });

    });

// CAMBIAR PESTAÑA

document.querySelectorAll(".tab-button")
    .forEach(button => {

        button.addEventListener("click", () => {

            currentTab = button.dataset.tab;

            document.querySelectorAll(".tab-button")
                .forEach(item => {

                    item.classList.toggle(
                        "active",
                        item.dataset.tab === currentTab
                    );

                });

            ["students", "activities", "grades"]
                .forEach(tab => {

                    $(tab + "-panel").hidden =
                        tab !== currentTab;

                });

        });

    });

// CARGAR ESTUDIANTES

async function loadStudents() {

    $("student-message").textContent = "";

    const { data, error } = await supabaseClient
        .from("students")
        .select("*")
        .eq("course_id", courseId)
        .order("list_number", { ascending: true });

    if (error) {

        console.error(error);

        $("student-message").textContent =
            "No se pudo cargar la lista de estudiantes.";

        return false;

    }

    students = data || [];

    $("student-total").textContent =
        students.length + " estudiantes";

    renderStudents();

    return true;

}

// MOSTRAR ESTUDIANTES

function renderStudents() {

    const search = $("student-search")
        .value.trim().toLowerCase();

    const filtered = students.filter(student =>

        student.full_name.toLowerCase().includes(search) ||
        String(student.list_number).includes(search)

    );

    $("student-list").replaceChildren();

    $("empty-students").hidden =
        students.length !== 0;

    filtered.forEach(student => {

        const row = element("tr");

        const number = element(
            "td", student.list_number
        );

        const name = element(
            "td", student.full_name
        );

        const actions = element("td");

        const wrapper = element(
            "div", undefined, "student-actions"
        );

        const edit = element(
            "button", "Editar", "edit-student"
        );

        edit.addEventListener("click", () => {

            openStudentModal(student);

        });

        const remove = element(
            "button", "Eliminar", "delete-student"
        );

        remove.addEventListener("click", () => {

            deleteStudent(student);

        });

        wrapper.append(edit, remove);
        actions.appendChild(wrapper);

        row.append(number, name, actions);

        $("student-list").appendChild(row);

    });

}

$("student-search").addEventListener(
    "input", renderStudents
);

// SIGUIENTE NÚMERO DE LISTA

function nextStudentNumber() {

    return students.reduce(

        (max, student) =>
            Math.max(max, student.list_number),

        0

    ) + 1;

}

// FORMULARIO DE ESTUDIANTE

function openStudentModal(student = null) {

    if (savingStudent || $("student-modal").open) {
        return;
    }

    editingStudentId = student ? student.id : null;

    $("student-form").reset();

    $("student-form-message").textContent = "";

    $("student-modal-title").textContent =
        student ? "Editar estudiante" : "Agregar estudiante";

    $("student-number").value =
        student ? student.list_number : nextStudentNumber();

    $("student-name").value =
        student ? student.full_name : "";

    $("student-modal").showModal();

}

$("add-student").addEventListener("click", () => {

    openStudentModal();

});

function closeStudentModal() {

    if (!savingStudent) {
        $("student-modal").close();
    }

}

$("close-student-modal").addEventListener(
    "click", closeStudentModal
);

$("cancel-student").addEventListener(
    "click", closeStudentModal
);

$("student-modal").addEventListener("cancel", event => {

    if (savingStudent) {
        event.preventDefault();
    }

});

// GUARDAR ESTUDIANTE

$("student-form").addEventListener("submit", async event => {

    event.preventDefault();

    if (savingStudent) return;

    const number = Number($("student-number").value);

    const name = $("student-name").value.trim();

    if (!name || !Number.isInteger(number) || number < 1) {

        $("student-form-message").textContent =
            "Completa los datos correctamente.";

        return;

    }

    const duplicated = students.some(student =>

        student.list_number === number &&
        student.id !== editingStudentId

    );

    if (duplicated) {

        $("student-form-message").textContent =
            "Ese número de lista ya está ocupado.";

        return;

    }

    savingStudent = true;

    $("save-student").disabled = true;

    $("save-student").textContent = "Guardando...";

    try {

        const studentData = {
            course_id: courseId,
            list_number: number,
            full_name: name
        };

        let result;

        if (editingStudentId) {

            result = await supabaseClient
                .from("students")
                .update(studentData)
                .eq("id", editingStudentId)
                .eq("course_id", courseId);

        } else {

            result = await supabaseClient
                .from("students")
                .insert(studentData);

        }

        if (result.error) {
            throw result.error;
        }

        $("student-modal").close();

        await loadStudents();
        await loadTrimester();

    } catch (error) {

        console.error(error);

        $("student-form-message").textContent =
            "No se pudo guardar el estudiante.";

    } finally {

        savingStudent = false;

        $("save-student").disabled = false;

        $("save-student").textContent = "Guardar";

    }

});

// ELIMINAR ESTUDIANTE

async function deleteStudent(student) {

    const confirmed = confirm(

        "¿Eliminar a " + student.full_name + "?\n\n" +
        "También se eliminarán sus puntajes de los tres " +
        "trimestres. Esta acción no se puede deshacer."

    );

    if (!confirmed) return;

    const { error } = await supabaseClient
        .from("students")
        .delete()
        .eq("id", student.id)
        .eq("course_id", courseId);

    if (error) {

        console.error(error);

        $("student-message").textContent =
            "No se pudo eliminar el estudiante.";

        return;

    }

    await loadStudents();
    await loadTrimester();

}

// IMPORTAR LISTA DESDE EXCEL

function getImportedNames() {

    return $("import-text").value
        .split(/\r?\n/)
        .map(name => name.trim())
        .filter(Boolean);

}

$("import-students").addEventListener("click", () => {

    if (importingStudents || $("import-modal").open) {
        return;
    }

    $("import-form").reset();

    $("import-count").textContent = "0 estudiantes";

    $("import-message").textContent = "";

    $("import-modal").showModal();

});

$("import-text").addEventListener("input", () => {

    $("import-count").textContent =
        getImportedNames().length + " estudiantes";

});

function closeImportModal() {

    if (!importingStudents) {
        $("import-modal").close();
    }

}

$("close-import-modal").addEventListener(
    "click", closeImportModal
);

$("cancel-import").addEventListener(
    "click", closeImportModal
);

$("import-modal").addEventListener("cancel", event => {

    if (importingStudents) {
        event.preventDefault();
    }

});

$("import-form").addEventListener("submit", async event => {

    event.preventDefault();

    if (importingStudents) return;

    const names = getImportedNames();

    if (
        names.length === 0 ||
        names.length > 200 ||
        names.some(name =>
            name.includes("\t") || name.length > 150
        )
    ) {

        $("import-message").textContent =
            "Pega una sola columna con entre 1 y 200 nombres.";

        return;

    }

    const confirmed = confirm(
        "¿Agregar " + names.length + " estudiantes al curso?"
    );

    if (!confirmed) return;

    importingStudents = true;

    $("save-import").disabled = true;

    $("save-import").textContent = "Importando...";

    try {

        if (!(await loadStudents())) {
            throw new Error("No se pudo comprobar la lista.");
        }

        const startNumber = nextStudentNumber();

        const records = names.map((name, index) => ({

            course_id: courseId,
            list_number: startNumber + index,
            full_name: name

        }));

        const { error } = await supabaseClient
            .from("students")
            .insert(records);

        if (error) throw error;

        $("import-modal").close();

        await loadStudents();
        await loadTrimester();

    } catch (error) {

        console.error(error);

        $("import-message").textContent =
            "No se pudo importar la lista.";

    } finally {

        importingStudents = false;

        $("save-import").disabled = false;

        $("save-import").textContent =
            "Importar estudiantes";

    }

});

// CARGAR REGISTROS DEL TRIMESTRE

async function loadTrimester() {

    const version = ++requestVersion;

    const trimester = currentTrimester;

    $("activities-title").textContent =
        "Actividades del " + trimester + "° trimestre";

    $("grades-title").textContent =
        "Calificaciones del " + trimester + "° trimestre";

    $("activity-total").textContent = "";

    $("activity-message").textContent = "Cargando...";

    $("grades-message").textContent = "Cargando...";

    $("activity-list").replaceChildren();

    $("grades-head").replaceChildren();

    $("grades-list").replaceChildren();

    $("empty-activities").hidden = true;

    try {

        const result = await supabaseClient
            .from("activities")
            .select("*")
            .eq("course_id", courseId)
            .eq("trimester", trimester)
            .order("activity_date", { ascending: true })
            .order("id", { ascending: true });

        if (version !== requestVersion) return;

        if (result.error) throw result.error;

        const activities = result.data || [];

        renderActivities(activities);

        $("activity-message").textContent = "";

        let scores = [];

        if (activities.length > 0) {

            const ids = activities.map(activity => activity.id);

            // Consultar por páginas para evitar omitir registros.

            const pageSize = 500;

            for (let start = 0; ; start += pageSize) {

                const scoreResult = await supabaseClient
                    .from("scores")
                    .select("id, student_id, activity_id, points, status")
                    .eq("course_id", courseId)
                    .in("activity_id", ids)
                    .order("id", { ascending: true })
                    .range(start, start + pageSize - 1);

                if (version !== requestVersion) return;

                if (scoreResult.error) {
                    throw scoreResult.error;
                }

                const page = scoreResult.data || [];

                scores.push(...page);

                if (page.length < pageSize) break;

            }

        }

        if (version !== requestVersion) return;

        renderGrades(activities, scores);

    } catch (error) {

        if (version !== requestVersion) return;

        console.error(error);

        $("activity-message").textContent =
            "No se pudieron cargar todos los registros.";

        $("grades-message").textContent =
            "No se pudieron cargar los puntajes.";

    }

}

// MOSTRAR ACTIVIDADES

function renderActivities(activities) {

    $("activity-total").textContent =
        activities.length + " actividades";

    $("empty-activities").hidden =
        activities.length !== 0;

    $("activity-list").replaceChildren();

    activities.forEach(activity => {

        const row = element("tr");

        const date = activity.activity_date
            ? activity.activity_date.split("-").reverse().join("/")
            : "—";

        row.append(

            element("td", activity.title),
            element("td", date),
            element("td", activity.min_points),
            element("td", activity.max_points),
            element("td", activity.requirement + "%")

        );

        $("activity-list").appendChild(row);

    });

}

// MOSTRAR PUNTAJES DEL TRIMESTRE

function renderGrades(activities, scores) {

    $("grades-head").replaceChildren();

    $("grades-list").replaceChildren();

    if (activities.length === 0) {

        $("grades-message").textContent =
            "Este trimestre todavía no tiene actividades.";

        return;

    }

    $("grades-message").textContent =
        "Puntajes registrados. La nota final se incorporará después.";

    const header = element("tr");

    header.append(

        element("th", "N°"),
        element("th", "Estudiante")

    );

    activities.forEach(activity => {

        header.appendChild(

            element("th", activity.title)

        );

    });

    header.appendChild(element("th", "Puntaje acumulado"));

    $("grades-head").appendChild(header);

    const scoreMap = new Map();

    scores.forEach(score => {

        scoreMap.set(

            score.student_id + ":" + score.activity_id,

            score

        );

    });

    students.forEach(student => {

        const row = element("tr");

        row.append(

            element("td", student.list_number),

            element("td", student.full_name)

        );

        let total = 0;
        let completed = 0;

        activities.forEach(activity => {

            const score = scoreMap.get(

                student.id + ":" + activity.id

            );

            let value = "—";

            if (score) {

                if (
                    score.status === "completed" &&
                    score.points !== null
                ) {

                    value = Number(score.points);

                    total += value;

                    completed++;

                } else if (score.status === "absent") {

                    value = "Ausente";

                } else if (score.status === "not_submitted") {

                    value = "No entregado";

                }

            }

            row.appendChild(element("td", value));

        });

        row.appendChild(

            element(
                "td",
                completed > 0
                    ? Number(total.toFixed(2))
                    : "—"
            )

        );

        $("grades-list").appendChild(row);

    });

}

// CONTROLAR SESIÓN

supabaseClient.auth.onAuthStateChange(event => {

    if (event === "SIGNED_OUT") {

        window.location.replace("index.html");

    }

});

// INICIAR PÁGINA

initializeCourse();
