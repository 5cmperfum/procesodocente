
const $ = id => document.getElementById(id);

const courseId =
    new URLSearchParams(window.location.search).get("id");

let currentCourse = null;
let students = [];
let editingStudentId = null;
let saving = false;

const studentModal = $("student-modal");
const importModal = $("import-modal");

// COMPROBAR SESIÓN Y CARGAR CURSO

async function initializeCourse() {

    try {

        const { data: authData, error: authError } =
            await supabaseClient.auth.getUser();

        if (authError || !authData.user) {

            window.location.replace("index.html");
            return;

        }

        if (!courseId) {

            window.location.replace("dashboard.html");
            return;

        }

        const { data, error } = await supabaseClient
            .from("courses")
            .select("*")
            .eq("id", courseId)
            .single();

        if (error || !data) {

            $("loading").textContent =
                "No se encontró el curso o no tienes acceso.";

            return;

        }

        currentCourse = data;

        $("course-title").textContent = data.name;
        $("course-subject").textContent = data.subject;

        $("course-period").textContent =
            data.year + " · " +
            data.trimester + "° trimestre";

        const colors = [
            "#0B2240",
            "#762F3D",
            "#9AAEBE",
            "#356859",
            "#62548C"
        ];

        if (colors.includes(data.color)) {

            $("course-banner").style.background = data.color;

            if (data.color === "#9AAEBE") {

                $("course-banner").style.color = "#0B2240";

            }

        }

        $("loading").hidden = true;
        $("course-app").hidden = false;

        await loadStudents();

    } catch (error) {

        console.error(error);

        $("loading").textContent =
            "No se pudo cargar el curso.";

    }

}

// CARGAR ESTUDIANTES

async function loadStudents() {

    $("student-message").textContent =
        "Cargando estudiantes...";

    try {

        const { data, error } = await supabaseClient
            .from("students")
            .select("*")
            .eq("course_id", courseId)
            .order("list_number", { ascending: true });

        if (error) throw error;

        students = data || [];

        $("student-total").textContent =
            "Total: " + students.length + " estudiantes";

        $("student-message").textContent = "";

        renderStudents();

        return true;

    } catch (error) {

        console.error(error);

        $("student-message").textContent =
            "No se pudo cargar la lista de estudiantes.";

        return false;

    }

}

// MOSTRAR ESTUDIANTES

function renderStudents() {

    const search = $("student-search")
        .value.trim().toLowerCase();

    const filtered = students.filter(student =>

        student.full_name.toLowerCase().includes(search)

        || String(student.list_number).includes(search)

    );

    $("student-list").replaceChildren();

    $("empty-students").hidden = students.length !== 0;

    filtered.forEach(student => {

        const row = document.createElement("tr");

        const numberCell = document.createElement("td");
        numberCell.textContent = student.list_number;

        const nameCell = document.createElement("td");
        nameCell.textContent = student.full_name;

        const actionsCell = document.createElement("td");

        const actions = document.createElement("div");
        actions.className = "student-actions";

        const editButton = document.createElement("button");
        editButton.className = "edit-student-button";
        editButton.textContent = "Editar";

        editButton.addEventListener("click", () => {

            openStudentModal(student);

        });

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-student-button";
        deleteButton.textContent = "Eliminar";

        deleteButton.addEventListener("click", () => {

            deleteStudent(student);

        });

        actions.append(editButton, deleteButton);
        actionsCell.append(actions);

        row.append(numberCell, nameCell, actionsCell);

        $("student-list").append(row);

    });

    if (students.length && !filtered.length) {

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 3;
        cell.textContent = "No se encontraron estudiantes.";

        row.append(cell);
        $("student-list").append(row);

    }

}

$("student-search").addEventListener(
    "input", renderStudents
);

// SIGUIENTE NÚMERO DE LISTA

function nextListNumber() {

    return Math.max(
        0,
        ...students.map(student => student.list_number)
    ) + 1;

}

// AGREGAR O EDITAR

function openStudentModal(student = null) {

    if (saving) return;

    $("student-form").reset();
    $("student-form-message").textContent = "";

    editingStudentId = student ? student.id : null;

    $("student-modal-title").textContent =
        student ? "Editar estudiante" : "Agregar estudiante";

    $("student-number").value =
        student ? student.list_number : nextListNumber();

    $("student-name").value =
        student ? student.full_name : "";

    studentModal.showModal();

}

$("add-student").addEventListener("click", async () => {

    if (await loadStudents()) {
        openStudentModal();
    }

});

function closeStudentModal() {

    if (!saving) studentModal.close();

}

$("close-student-modal").addEventListener(
    "click", closeStudentModal
);

$("cancel-student").addEventListener(
    "click", closeStudentModal
);

$("student-form").addEventListener("submit", async event => {

    event.preventDefault();

    if (saving) return;

    const studentData = {

        course_id: courseId,

        list_number: Number($("student-number").value),

        full_name: $("student-name").value.trim()

    };

    if (!studentData.full_name) {

        $("student-form-message").textContent =
            "Ingresa el nombre del estudiante.";

        return;

    }

    const duplicate = students.some(student =>

        student.list_number === studentData.list_number

        && student.id !== editingStudentId

    );

    if (duplicate) {

        $("student-form-message").textContent =
            "Este número de lista ya está ocupado.";

        return;

    }

    saving = true;
    $("save-student").disabled = true;

    try {

        let result;

        if (editingStudentId) {

            result = await supabaseClient
                .from("students")
                .update(studentData)
                .eq("id", editingStudentId)
                .eq("course_id", courseId)
                .select("id")
                .single();

        } else {

            result = await supabaseClient
                .from("students")
                .insert(studentData)
                .select("id")
                .single();

        }

        if (result.error) throw result.error;

        studentModal.close();

        await loadStudents();

    } catch (error) {

        console.error(error);

        $("student-form-message").textContent =
            error.code === "23505"
            ? "Este número de lista ya está ocupado."
            : "No se pudo guardar el estudiante.";

    } finally {

        saving = false;
        $("save-student").disabled = false;

    }

});

// ELIMINAR ESTUDIANTE

async function deleteStudent(student) {

    if (saving) return;

    const confirmed = confirm(

        "¿Eliminar a " + student.full_name + "?\n\n" +

        "También se eliminarán sus puntajes registrados. " +

        "Esta acción no se puede deshacer."

    );

    if (!confirmed) return;

    saving = true;

    try {

        const { error } = await supabaseClient
            .from("students")
            .delete()
            .eq("id", student.id)
            .eq("course_id", courseId)
            .select("id")
            .single();

        if (error) throw error;

        await loadStudents();

    } catch (error) {

        console.error(error);

        alert("No se pudo eliminar el estudiante.");

    } finally {

        saving = false;

    }

}

// IMPORTAR LISTA DESDE EXCEL

function getImportedNames() {

    return $("import-text").value

        .split(/\r?\n/)

        .map(line => line.trim())

        .filter(line => line.length > 0);

}

$("import-text").addEventListener("input", () => {

    $("import-count").textContent =
        getImportedNames().length + " estudiantes detectados";

});

$("import-students").addEventListener("click", async () => {

    if (saving) return;

    if (!(await loadStudents())) return;

    $("import-form").reset();

    $("import-count").textContent =
        "0 estudiantes detectados";

    $("import-message").textContent = "";

    importModal.showModal();

});

function closeImportModal() {

    if (!saving) importModal.close();

}

$("close-import-modal").addEventListener(
    "click", closeImportModal
);

$("cancel-import").addEventListener(
    "click", closeImportModal
);

$("import-form").addEventListener("submit", async event => {

    event.preventDefault();

    if (saving) return;

    const names = getImportedNames();

    if (!names.length) {

        $("import-message").textContent =
            "Pega una lista de estudiantes.";

        return;

    }

    if (names.some(name => name.includes("\t"))) {

        $("import-message").textContent =
            "Copia solamente una columna de Excel.";

        return;

    }

    if (names.some(name => name.length > 200)) {

        $("import-message").textContent =
            "Revisa los nombres demasiado largos.";

        return;

    }

    if (names.length > 200) {

        $("import-message").textContent =
            "Importa un máximo de 200 estudiantes por vez.";

        return;

    }

    const confirmed = confirm(

        "¿Agregar " + names.length +

        " estudiantes al curso? Los alumnos existentes " +

        "se conservarán."

    );

    if (!confirmed) return;

    saving = true;
    $("save-import").disabled = true;

    try {

        if (!(await loadStudents())) {

            throw new Error("No se pudo actualizar la lista");

        }

        const startNumber = nextListNumber();

        const records = names.map((name, index) => ({

            course_id: courseId,

            list_number: startNumber + index,

            full_name: name

        }));

        const { error } = await supabaseClient
            .from("students")
            .insert(records);

        if (error) throw error;

        importModal.close();

        await loadStudents();

    } catch (error) {

        console.error(error);

        $("import-message").textContent =
            "No se pudo importar la lista. Revisa los datos.";

    } finally {

        saving = false;
        $("save-import").disabled = false;

    }

});

// EVITAR CERRAR DURANTE EL GUARDADO

[studentModal, importModal].forEach(modal => {

    modal.addEventListener("cancel", event => {

        if (saving) event.preventDefault();

    });

});

// NAVEGACIÓN ENTRE PESTAÑAS

document.querySelectorAll(".tab-button")
    .forEach(button => {

        button.addEventListener("click", () => {

            document.querySelectorAll(".tab-button")
                .forEach(item => {

                    item.classList.remove("active");

                    $(item.dataset.tab + "-panel").hidden = true;

                });

            button.classList.add("active");

            $(button.dataset.tab + "-panel").hidden = false;

        });

    });

supabaseClient.auth.onAuthStateChange(event => {

    if (event === "SIGNED_OUT") {

        window.location.replace("index.html");

    }

});

initializeCourse();
