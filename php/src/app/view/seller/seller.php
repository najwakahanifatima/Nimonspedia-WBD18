<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Seller Dashboard</title>
    <link rel="icon" href="/public/img/favicon.svg">
    <link rel="stylesheet" href="/public/css/style.css">
    <script src="/public/javascript/checkAuth.js"></script>
</head>
<body>
    <?php include __DIR__ . '/../layout/navbar.php'; ?>
    <div class="dashboard-container">
        <header>
            <h1>Welcome, <span id="userName">Loading...</span>!</h1>
        </header>
        
        <main>
            <h2>Seller Dashboard</h2>
            <p>Email: <span id="userEmail">Loading...</span></p>
            <p>Role: <span id="userRole">Loading...</span></p>
        </main>
    </div>
    
    <script>
        checkAuth({
            requireAuth: true,
            allowedRoles: ['SELLER'],
            redirectIfNotAuth: '/app/view/guest.php',
            onSuccess: function(data) {
                document.getElementById('userName').textContent = data.user.name;
                document.getElementById('userEmail').textContent = data.user.email;
                document.getElementById('userRole').textContent = data.user.role;
            }
        });
    </script>
</body>
</html>