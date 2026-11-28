
const app = document.getElementById("app");
const loading = document.getElementById("loading");

// COMPROBAR SESIÓN

async function checkSession() {

    try {

        const { data, error } =
            await supabaseClient.auth.getUser();

        if (error || !data.user) {

            window.location.replace("index.html");
            return;

        }

        const user = data.user;

        document.getElementById("user-email").textContent =
            user.email || "";

        document.getElementById("avatar").textContent =
            (user.email || "P").charAt(0).toUpperCase();

        loading.hidden = true;
        app.hidden = false;

        await loadCourses();

    } catch (error) {

        loading.textContent =
            "No se pudo comprobar la sesión. Recarga la página.";

    }

}

checkSession();

supabaseClient.auth.onAuthStateChange(event => {

    if (event === "SIGNED_OUT") {
        window.location.replace("index.html");
    }

});

// NAVEGACIÓN

const navButtons =
    document.querySelectorAll(".nav-button[data-page]");

function showPage(page) {

    navButtons.forEach(button => {

        button.classList.toggle(
            "active",
            button.dataset.page === page
        );

    });

    document.getElementById("page-title").textContent =
        page === "Inicio" ? "Panel principal" : page;

    document.getElementById("home-section").hidden =
        page !== "Inicio";

    document.getElementById("courses-section").hidden =
        page !== "Inicio" && page !== "Mis cursos";

    document.getElementById("recent-section").hidden =
        page !== "Inicio";

    document.getElementById("other-section").hidden =
        page === "Inicio" || page === "Mis cursos";

    document.getElementById("section-title").textContent =
        page;

}

navButtons.forEach(button => {

    button.addEventListener("click", () => {

        showPage(button.dataset.page);

    });

});

// CERRAR SESIÓN

document.getElementById("logout-button")
    .addEventListener("click", async () => {

        try {

            const { error } =
                await supabaseClient.auth.signOut();

            if (error) {

                alert("No se pudo cerrar la sesión.");
                return;

            }

            window.location.replace("index.html");

        } catch (error) {

            alert("Error de conexión. Intenta nuevamente.");

        }

    });
