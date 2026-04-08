<?php
header('Content-Type: application/json');
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    http_response_code(200);
    exit(0);
}

require_once 'db.php';

$db = new Database();
$conn = $db->getConnection();

if (!$conn) {
    echo json_encode(['success' => false, 'message' => 'Database connection failed']);
    exit;
}

$status = $_GET['status'] ?? 'all';
$search = $_GET['search'] ?? '';

try {
    $query = "SELECT 
                u.*,
                (SELECT COUNT(*) FROM cars WHERE user_id = u.id) as total_listings,
                (SELECT COUNT(*) FROM payments WHERE user_id = u.id) as total_payments,
                (SELECT COUNT(*) FROM payments WHERE user_id = u.id AND status = 'verified') as verified_payments,
                (SELECT COUNT(*) FROM cars WHERE user_id = u.id AND is_featured = 1) as featured_listings
              FROM users u
              WHERE 1=1";
    
    $params = [];
    $types = '';
    
    if ($status !== 'all') {
        $query .= " AND u.status = ?";
        $params[] = $status;
        $types .= 's';
    }
    
    if (!empty($search)) {
        $query .= " AND (
                    u.id LIKE ? OR 
                    u.username LIKE ? OR 
                    u.email LIKE ? OR 
                    u.name LIKE ? OR
                    u.phone LIKE ?
                  )";
        $searchTerm = "%$search%";
        $params = array_merge($params, [$searchTerm, $searchTerm, $searchTerm, $searchTerm, $searchTerm]);
        $types .= 'sssss';
    }
    
    $query .= " ORDER BY u.created_at DESC";
    
    $stmt = $conn->prepare($query);
    
    if ($stmt) {
        if (!empty($params)) {
            $stmt->bind_param($types, ...$params);
        }
        
        $stmt->execute();
        $result = $stmt->get_result();
        
        $users = [];
        while ($row = $result->fetch_assoc()) {
            $users[] = [
                'id' => $row['id'],
                'username' => $row['username'],
                'email' => $row['email'],
                'name' => $row['name'],
                'phone' => $row['phone'],
                'balance' => (float)$row['balance'],
                'status' => $row['status'] ?? 'active',
                'created_at' => $row['created_at'],
                'last_login' => $row['last_login'],
                'address' => $row['address'],
                'total_listings' => (int)$row['total_listings'],
                'total_payments' => (int)$row['total_payments'],
                'verified_payments' => (int)$row['verified_payments'],
                'featured_listings' => (int)$row['featured_listings']
            ];
        }
        
        echo json_encode([
            'success' => true,
            'users' => $users,
            'count' => count($users)
        ]);
        
        $stmt->close();
    }
    
} catch (Exception $e) {
    error_log('Admin users error: ' . $e->getMessage());
    echo json_encode(['success' => false, 'message' => 'Unable to fetch users', 'users' => []]);
}

$conn->close();
?>