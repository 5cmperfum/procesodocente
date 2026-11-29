
// PEGADO MASIVO DE PUNTAJES DESDE EXCEL

document.addEventListener("paste", event => {

    const input = event.target;

    if (
        !(input instanceof HTMLInputElement) ||
        !input.matches("#grades-list .score-input") ||
        input.disabled
    ) return;

    if (!event.clipboardData) return;

    const text = event.clipboardData.getData("text/plain");

    if (!text) return;

    event.preventDefault();

    const notice = document.getElementById("grade-notice");

    // EVITAR PEGADOS CON EL BUSCADOR ACTIVO

    const search = document.getElementById("grades-search");

    if (search && search.value.trim() !== "") {

        notice.textContent =
            "Limpia el buscador antes de pegar puntajes.";

        return;

    }

    // CONVERTIR DATOS DE EXCEL EN FILAS Y COLUMNAS

    const data = text
        .replace(/\r\n/g, "\n")
        .replace(/\r/g, "\n")
        .replace(/\n$/, "")
        .split("\n")
        .map(row => row.split("\t"));

    // OBTENER LAS FILAS DE ESTUDIANTES

    const rows = Array.from(
        document.querySelectorAll("#grades-list tr")
    );

    const currentRow = input.closest("tr");

    const startRow = rows.indexOf(currentRow);

    const currentInputs = Array.from(
        currentRow.querySelectorAll(".score-input")
    );

    const startColumn = currentInputs.indexOf(input);

    if (startRow < 0 || startColumn < 0) return;

    const changes = [];

    // VALIDAR TODOS LOS PUNTAJES ANTES DE PEGAR

    for (let r = 0; r < data.length; r++) {

        const targetRow = rows[startRow + r];

        if (!targetRow) {

            notice.textContent =
                "La cantidad de filas supera " +
                "el número de estudiantes disponibles.";

            return;

        }

        const targetInputs = Array.from(
            targetRow.querySelectorAll(".score-input")
        );

        for (let c = 0; c < data[r].length; c++) {

            const targetInput =
                targetInputs[startColumn + c];

            if (!targetInput || targetInput.disabled) {

                notice.textContent =
                    "Los datos superan la cantidad " +
                    "de actividades disponibles.";

                return;

            }

            const value = data[r][c]
                .trim()
                .replace(",", ".");

            // IGNORAR CASILLAS VACÍAS DE EXCEL

            if (value === "") continue;

            const studentName =
                targetRow.dataset.studentName || "";

            // COMPROBAR FORMATO NUMÉRICO

            if (!/^-?\d+(?:\.\d+)?$/.test(value)) {

                notice.textContent =
                    "Se encontró un dato no numérico: " +
                    value + ". Estudiante: " + studentName;

                return;

            }

            const points = Number(value);

            const min = Number(targetInput.min);

            const max = Number(targetInput.max);

            // COMPROBAR RANGO PERMITIDO

            if (
                !Number.isFinite(points) ||
                points < min ||
                points > max
            ) {

                notice.textContent =
                    "Puntaje fuera del rango permitido: " +
                    value + ". Estudiante: " +
                    studentName +
                    ". Rango: " + min + " a " + max + ".";

                return;

            }

            // COMPROBAR DECIMALES Y RESTRICCIONES

            const validator = targetInput.cloneNode();

            validator.value = value;

            if (!validator.checkValidity()) {

                notice.textContent =
                    "Puntaje inválido: " + value +
                    ". Estudiante: " + studentName;

                return;

            }

            changes.push({

                input: targetInput,

                value: value

            });

        }

    }

    if (changes.length === 0) {

        notice.textContent =
            "No se encontraron puntajes para pegar.";

        return;

    }

    // COMPROBAR SI SE REEMPLAZARÁN PUNTAJES

    const overwritten = changes.filter(change =>

        change.input.value !== "" &&
        Number(change.input.value) !== Number(change.value)

    ).length;

    if (overwritten > 0) {

        const confirmed = window.confirm(

            "Se reemplazarán " + overwritten +
            " puntajes existentes.\n\n" +
            "¿Deseas continuar?"

        );

        if (!confirmed) return;

    }

    // APLICAR LOS PUNTAJES

    changes.forEach(change => {

        change.input.value = change.value;

        change.input.dispatchEvent(

            new Event("input", {

                bubbles: true

            })

        );

    });

    // MOSTRAR RESULTADO

    notice.textContent =
        "Se pegaron " + changes.length +
        " puntajes correctamente. " +
        "Recuerda guardar los cambios.";

});
