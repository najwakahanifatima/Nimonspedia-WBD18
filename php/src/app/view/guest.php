<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Guest</title>
    <link rel="icon" href="/public/img/favicon.svg">
    <script src="/public/javascript/checkAuth.js"></script>
</head>
<body>
    <h1>Welcome, Guest!</h1>
    <p>You are currently not logged in. Please log in to access more features.</p>
    <a href="/app/view/auth/login.php">Login</a> | <a href="/app/view/auth/register.php">Register</a>
    <script>
        checkAuth({
            requireAuth: false,
            redirectIfAuth: 'auto',
            redirectIfNotAuth: null
        });
    </script>
</body>
</html>