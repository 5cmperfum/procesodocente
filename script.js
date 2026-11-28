
const form = document.getElementById("login-form");
const message = document.getElementById("message");
const button = form.querySelector("button");

form.addEventListener("submit", async function(event) {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    message.style.color = "#64748b";
    message.textContent = "Iniciando sesión...";
    button.disabled = true;

    try {
        const { data, error } =
            await supabaseClient.auth.signInWithPassword({
                email: email,
                password: password
            });

        if (error) {
            message.style.color = "#dc2626";
            message.textContent =
                "No se pudo iniciar sesión. Revisa tus datos.";
            return;
        }

        message.style.color = "#16a34a";
        message.textContent = "¡Inicio de sesión exitoso!";
        document.getElementById("password").value = "";

    } catch (error) {
        message.style.color = "#dc2626";
        message.textContent = "Error de conexión. Intenta nuevamente.";
    } finally {
        button.disabled = false;
    }
});

