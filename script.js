
const form = document.getElementById("login-form");
const message = document.getElementById("message");

const button = form.querySelector(
    'button[type="submit"]'
);

form.addEventListener("submit", async function(event) {

    event.preventDefault();

    const email =
        document.getElementById("email").value.trim();

    const password =
        document.getElementById("password").value;

    message.style.color = "#64748b";
    message.textContent = "Iniciando sesión...";

    button.disabled = true;
    button.textContent = "Ingresando...";

    try {

        const { data, error } =
            await supabaseClient.auth.signInWithPassword({
                email: email,
                password: password
            });

        if (error) {

            message.style.color = "#762F3D";
            message.textContent =
                "Correo o contraseña incorrectos.";

            return;
        }

        message.style.color = "#16803c";
        message.textContent =
            "¡Inicio de sesión exitoso!";

        document.getElementById("password").value = "";

        // Activaremos esta redirección cuando
        // terminemos de crear el panel principal.

        // window.location.href = "dashboard.html";

    } catch (error) {

        message.style.color = "#762F3D";
        message.textContent =
            "Error de conexión. Intenta nuevamente.";

    } finally {

        button.disabled = false;
        button.textContent = "Iniciar sesión";

    }

});
