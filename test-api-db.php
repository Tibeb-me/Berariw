<?php
// test-api-db.php
error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "Testing database connection...<br>";

require_once 'api/db.php';

if (class_exists('Database')) {
    echo "✓ Database class found<br>";
    
    $db = new Database();
    $conn = $db->getConnection();
    
    if ($conn) {
        echo "✓ Database connection successful<br>";
        
        // Test a simple query
        $result = $conn->query("SELECT 1");
        if ($result) {
            echo "✓ Query test successful<br>";
        } else {
            echo "✗ Query failed: " . $conn->error . "<br>";
        }
    } else {
        echo "✗ Connection failed<br>";
    }
} else {
    echo "✗ Database class not found<br>";
}
?>