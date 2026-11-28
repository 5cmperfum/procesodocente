
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>ProcesoDocente | Panel principal</title>

    <link rel="stylesheet" href="dashboard.css">
    <link rel="stylesheet" href="courses.css">
</head>

<body>

    <div class="app" id="app" hidden>

        <aside class="sidebar">

            <div class="brand">
                <div class="logo">PD</div>
                <h2>ProcesoDocente</h2>
                <p>Gestión de evaluaciones</p>
            </div>

            <div class="menu-label">MENÚ PRINCIPAL</div>

            <nav class="navigation">

                <button class="nav-button active" data-page="Inicio">
                    <span>⌂</span> Inicio
                </button>

                <button class="nav-button" data-page="Mis cursos">
                    <span>▤</span> Mis cursos
                </button>

                <button class="nav-button" data-page="Actividades">
                    <span>☷</span> Actividades
                </button>

                <button class="nav-button" data-page="Calificaciones">
                    <span>✓</span> Calificaciones
                </button>

                <button class="nav-button" data-page="Exportar datos">
                    <span>↓</span> Exportar datos
                </button>

                <button class="nav-button" data-page="Configuración">
                    <span>⚙</span> Configuración
                </button>

            </nav>

            <div class="sidebar-footer">
                <button id="logout-button" class="nav-button">
                    <span>↪</span> Cerrar sesión
                </button>
            </div>

        </aside>

        <main class="main-content">

            <header class="topbar">

                <h3 id="page-title">Panel principal</h3>

                <div class="profile">
                    <div class="avatar" id="avatar">P</div>
                    <div>
                        <strong>Docente</strong>
                        <small id="user-email"></small>
                    </div>
                </div>

            </header>

            <section id="home-section">

                <div class="welcome">
                    <h1>¡Bienvenido a ProcesoDocente!</h1>
                    <p>
                        Gestiona tus cursos y evaluaciones de
                        proceso desde un solo lugar.
                    </p>
                </div>

                <div class="stats">

                    <article class="stat-card">
                        <span class="stat-icon">▤</span>
                        <p>Cursos registrados</p>
                        <h2 id="courses-count">0</h2>
                    </article>

                    <article class="stat-card">
                        <span class="stat-icon">♙</span>
                        <p>Estudiantes</p>
                        <h2 id="students-count">0</h2>
                    </article>

                    <article class="stat-card">
                        <span class="stat-icon">☷</span>
                        <p>Actividades de proceso</p>
                        <h2 id="activities-count">0</h2>
                    </article>

                </div>

            </section>

            <section class="section" id="courses-section">

                <div class="section-header">
                    <h2>Mis cursos</h2>

                    <button class="primary-button" id="new-course">
                        + Nuevo curso
                    </button>
                </div>

                <p id="courses-message" role="status"></p>

                <div class="course-grid" id="course-list"></div>

                <div class="empty-state" id="empty-courses" hidden>
                    <div class="empty-icon">▤</div>
                    <h3>Aún no tienes cursos</h3>
                    <p>
                        Crea tu primer curso para comenzar
                        a registrar estudiantes y actividades.
                    </p>
                </div>

            </section>

            <section class="section" id="recent-section">

                <div class="section-header">
                    <h2>Actividades recientes</h2>
                </div>

                <div class="empty-state">
                    <div class="empty-icon">☷</div>
                    <h3>No hay actividades recientes</h3>
                    <p>
                        Tus actividades aparecerán aquí
                        cuando comiences a registrarlas.
                    </p>
                </div>

            </section>

            <section id="other-section" hidden>

                <div class="empty-state">
                    <h2 id="section-title"></h2>
                    <p>
                        Esta sección estará disponible próximamente.
                    </p>
                </div>

            </section>

            <footer class="main-footer">
                ProcesoDocente · Gestión de evaluaciones escolares
            </footer>

        </main>

    </div>

    <div id="loading" class="loading">
        Comprobando sesión...
    </div>

    <!-- FORMULARIO DE CURSOS -->

    <dialog id="course-modal" class="modal">

        <div class="modal-header">
            <h2 id="modal-title">Crear nuevo curso</h2>
            <button type="button" id="close-modal"
                class="close-button" aria-label="Cerrar">
                ×
            </button>
        </div>

        <p class="modal-subtitle">
            Completa la información de tu curso.
        </p>

        <form id="course-form">

            <label for="course-name">Nombre del curso</label>

            <input
                type="text"
                id="course-name"
                placeholder="Ej.: 3° Medio A"
                maxlength="80"
                required
            >

            <label for="course-subject">Asignatura</label>

            <input
                type="text"
                id="course-subject"
                placeholder="Ej.: Matemática"
                maxlength="100"
                required
            >

            <div class="form-row">

                <div>
                    <label for="course-year">Año escolar</label>
                    <input type="number" id="course-year"
                        min="2000" max="2100" required>
                </div>

                <div>
                    <label for="course-trimester">Trimestre</label>
                    <select id="course-trimester">
                        <option value="1">1° trimestre</option>
                        <option value="2">2° trimestre</option>
                        <option value="3">3° trimestre</option>
                    </select>
                </div>

            </div>

            <label>Color del curso</label>

            <div class="color-options">

                <button type="button" class="color-option selected"
                    data-color="#0B2240" aria-label="Azul marino"
                    style="background:#0B2240"></button>

                <button type="button" class="color-option"
                    data-color="#762F3D" aria-label="Burdeos"
                    style="background:#762F3D"></button>

                <button type="button" class="color-option"
                    data-color="#9AAEBE" aria-label="Gris azulado"
                    style="background:#9AAEBE"></button>

                <button type="button" class="color-option"
                    data-color="#356859" aria-label="Verde"
                    style="background:#356859"></button>

                <button type="button" class="color-option"
                    data-color="#62548C" aria-label="Morado"
                    style="background:#62548C"></button>

            </div>

            <p id="form-message" role="status"></p>

            <div class="modal-actions">

                <button type="button" id="cancel-modal"
                    class="secondary-button">
                    Cancelar
                </button>

                <button type="submit" id="save-course"
                    class="primary-button">
                    Crear curso
                </button>

            </div>

        </form>

    </dialog>

    <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
    <script src="supabase.js"></script>
    <script src="courses.js"></script>
    <script src="dashboard.js"></script>

</body>
</html>
