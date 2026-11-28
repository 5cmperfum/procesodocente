
// ADMINISTRACIÓN DE ACTIVIDADES

let editingActivityId = null;
let activityTrimester = 1;
let savingActivity = false;
let deletingActivity = false;

// CREAR FORMULARIO DE ACTIVIDADES

const activityModal = document.createElement("dialog");

activityModal.id = "activity-modal";
activityModal.className = "modal";

activityModal.innerHTML = `
    <div class="modal-header">
        <h2 id="activity-modal-title">Nueva actividad</h2>

        <button type="button"
            id="close-activity-modal"
            class="close-button"
            aria-label="Cerrar">×</button>
    </div>

    <p id="activity-trimester-label"></p>

    <form id="activity-form">

        <label for="activity-name">
            Nombre de la actividad
        </label>

        <input type="text"
            id="activity-name"
            maxlength="150"
            placeholder="Ej.: Guía de ejercicios"
            required>

        <label for="activity-description">
            Descripción (opcional)
        </label>

        <textarea
            id="activity-description"
            rows="3"
            maxlength="1000"
            placeholder="Describe la actividad..."></textarea>

        <label for="activity-date">
            Fecha de realización
        </label>

        <input type="date"
            id="activity-date"
            required>

        <div class="form-row">

            <div>
                <label for="activity-min">
                    Puntaje mínimo
                </label>

                <input type="number"
                    id="activity-min"
                    min="0"
                    max="99999999.99"
                    step="0.01"
                    value="0"
                    required>
            </div>

            <div>
                <label for="activity-max">
                    Puntaje máximo
                </label>

                <input type="number"
                    id="activity-max"
                    min="0.01"
                    max="99999999.99"
                    step="0.01"
                    required>
            </div>

        </div>

        <label for="activity-requirement">
            Exigencia (%)
        </label>

        <input type="number"
            id="activity-requirement"
            min="0.01"
            max="99.99"
            step="0.01"
            value="60"
            required>

        <p id="activity-form-message" role="status"></p>

        <div class="modal-actions">

            <button type="button"
                id="cancel-activity"
                class="secondary-button">
                Cancelar
            </button>

            <button type="submit"
                id="save-activity"
                class="primary-button">
                Guardar actividad
            </button>

        </div>

    </form>
`;

document.body.appendChild(activityModal);

// BOTÓN NUEVA ACTIVIDAD

const newActivityButton = document.createElement("button");

newActivityButton.id = "new-activity";
newActivityButton.className = "primary-button";
newActivityButton.textContent = "+ Nueva actividad";

document.querySelector(
    "#activities-panel .panel-header"
).appendChild(newActivityButton);

// COLUMNA DE ACCIONES

const activityTableHeader = document.querySelector(
    "#activities-panel thead tr"
);

const activityActionsHeader = document.createElement("th");

activityActionsHeader.textContent = "Acciones";

activityTableHeader.appendChild(activityActionsHeader);

// RESUMEN DE PUNTAJES

const activitySummary = document.createElement("div");

activitySummary.id = "activity-summary";
activitySummary.className = "activity-summary";

document.getElementById("activities-panel")
    .appendChild(activitySummary);

// FECHA LOCAL

function getLocalActivityDate() {

    const date = new Date();

    const year = date.getFullYear();

    const month = String(
        date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        date.getDate()
    ).padStart(2, "0");

    return year + "-" + month + "-" + day;

}

// ABRIR FORMULARIO

function openActivityModal(activity = null) {

    if (
        savingActivity ||
        deletingActivity ||
        activityModal.open
    ) return;

    editingActivityId = activity
        ? activity.id
        : null;

    activityTrimester = activity
        ? Number(activity.trimester)
        : currentTrimester;

    $("activity-form").reset();

    $("activity-form-message").textContent = "";

    $("activity-modal-title").textContent =
        activity ? "Editar actividad" : "Nueva actividad";

    $("activity-trimester-label").textContent =
        activityTrimester + "° trimestre";

    $("activity-name").value =
        activity ? activity.title : "";

    $("activity-description").value =
        activity ? activity.description || "" : "";

    $("activity-date").value =
        activity ? activity.activity_date : getLocalActivityDate();

    $("activity-min").value =
        activity ? activity.min_points : 0;

    $("activity-max").value =
        activity ? activity.max_points : "";

    $("activity-requirement").value =
        activity ? activity.requirement : 60;

    $("save-activity").textContent =
        activity ? "Guardar cambios" : "Guardar actividad";

    activityModal.showModal();

}

newActivityButton.addEventListener("click", () => {

    openActivityModal();

});

// CERRAR FORMULARIO

function closeActivityModal() {

    if (!savingActivity) {

        activityModal.close();

    }

}

$("close-activity-modal").addEventListener(
    "click", closeActivityModal
);

$("cancel-activity").addEventListener(
    "click", closeActivityModal
);

activityModal.addEventListener("cancel", event => {

    if (savingActivity) {

        event.preventDefault();

    }

});

// GUARDAR ACTIVIDAD

$("activity-form").addEventListener("submit", async event => {

    event.preventDefault();

    if (savingActivity || deletingActivity) return;

    const activityData = {

        course_id: courseId,

        trimester: activityTrimester,

        title: $("activity-name").value.trim(),

        description:
            $("activity-description").value.trim() || null,

        activity_date: $("activity-date").value,

        min_points: Number($("activity-min").value),

        max_points: Number($("activity-max").value),

        requirement: Number(
            $("activity-requirement").value
        )

    };

    const message = $("activity-form-message");

    message.textContent = "";

    if (!activityData.title || !activityData.activity_date) {

        message.textContent =
            "Completa los campos obligatorios.";

        return;

    }

    if (
        !Number.isFinite(activityData.min_points) ||
        !Number.isFinite(activityData.max_points) ||
        activityData.min_points < 0 ||
        activityData.max_points <= activityData.min_points ||
        activityData.max_points > 99999999.99
    ) {

        message.textContent =
            "El puntaje máximo debe ser mayor que el mínimo.";

        return;

    }

    if (
        !Number.isFinite(activityData.requirement) ||
        activityData.requirement <= 0 ||
        activityData.requirement >= 100
    ) {

        message.textContent =
            "La exigencia debe ser mayor que 0 y menor que 100.";

        return;

    }

    savingActivity = true;

    $("save-activity").disabled = true;

    $("save-activity").textContent = "Guardando...";

    try {

        let result;

        if (editingActivityId) {

            result = await supabaseClient
                .from("activities")
                .update(activityData)
                .eq("id", editingActivityId)
                .eq("course_id", courseId)
                .eq("trimester", activityTrimester)
                .select("id")
                .single();

        } else {

            result = await supabaseClient
                .from("activities")
                .insert(activityData)
                .select("id")
                .single();

        }

        if (result.error) throw result.error;

        activityModal.close();

        await loadTrimester();

    } catch (error) {

        console.error(error);

        message.textContent =
            "No se pudo guardar la actividad. " +
            "Comprueba los datos y los puntajes existentes.";

    } finally {

        savingActivity = false;

        $("save-activity").disabled = false;

        $("save-activity").textContent =
            editingActivityId
                ? "Guardar cambios"
                : "Guardar actividad";

    }

});

// ELIMINAR ACTIVIDAD

async function deleteActivity(activity, button) {

    if (deletingActivity || savingActivity) return;

    const confirmed = window.confirm(

        "¿Eliminar esta actividad?\n\n" +

        activity.title + "\n" +

        activity.trimester + "° trimestre\n\n" +

        "También se eliminarán todos los puntajes " +
        "registrados en esta actividad.\n\n" +

        "Esta acción no se puede deshacer."

    );

    if (!confirmed) return;

    deletingActivity = true;

    button.disabled = true;

    button.textContent = "Eliminando...";

    try {

        const { data, error } = await supabaseClient
            .from("activities")
            .delete()
            .eq("id", activity.id)
            .eq("course_id", courseId)
            .eq("trimester", activity.trimester)
            .select("id")
            .single();

        if (error) throw error;

        if (!data || data.id !== activity.id) {

            throw new Error(
                "No se pudo confirmar la eliminación."
            );

        }

        await loadTrimester();

    } catch (error) {

        console.error(error);

        $("activity-message").textContent =
            "No se pudo confirmar la eliminación. " +
            "Recarga la página antes de intentarlo nuevamente.";

    } finally {

        deletingActivity = false;

        button.disabled = false;

        button.textContent = "Eliminar";

    }

}

// ACTUALIZAR TABLA DE ACTIVIDADES

renderActivities = function (activities) {

    $("activity-total").textContent =
        activities.length + " actividades";

    $("empty-activities").hidden =
        activities.length !== 0;

    $("activity-list").replaceChildren();

    let totalMin = 0;
    let totalMax = 0;

    activities.forEach(activity => {

        totalMin += Number(activity.min_points);
        totalMax += Number(activity.max_points);

        const row = element("tr");

        const date = activity.activity_date
            ? activity.activity_date
                .split("-").reverse().join("/")
            : "—";

        const titleCell = element("td");

        titleCell.appendChild(
            element("strong", activity.title)
        );

        if (activity.description) {

            titleCell.appendChild(

                element(
                    "p",
                    activity.description,
                    "activity-description"
                )

            );

        }

        const actions = element("td");

        const wrapper = element(
            "div", undefined, "activity-actions"
        );

        const editButton = element(
            "button", "Editar", "secondary-button"
        );

        editButton.addEventListener("click", () => {

            openActivityModal(activity);

        });

        const deleteButton = element(
            "button", "Eliminar", "delete-course-button"
        );

        deleteButton.addEventListener("click", () => {

            deleteActivity(activity, deleteButton);

        });

        wrapper.append(editButton, deleteButton);

        actions.appendChild(wrapper);

        row.append(

            titleCell,

            element("td", date),

            element("td", activity.min_points),

            element("td", activity.max_points),

            element("td", activity.requirement + "%"),

            actions

        );

        $("activity-list").appendChild(row);

    });

    activitySummary.replaceChildren();

    activitySummary.append(

        element(
            "h3",
            "Puntajes acumulados del trimestre"
        ),

        element(
            "p",
            "Puntaje mínimo total: " +
            Number(totalMin.toFixed(2)) + " puntos"
        ),

        element(
            "p",
            "Puntaje máximo total: " +
            Number(totalMax.toFixed(2)) + " puntos"
        )

    );

};

// LIMPIAR RESUMEN AL CAMBIAR DE TRIMESTRE

const originalLoadTrimester = loadTrimester;

loadTrimester = async function () {

    activitySummary.replaceChildren();

    await originalLoadTrimester();

};
