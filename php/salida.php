<?php
include 'conexion.php';

$database = new Database();
$db = $database->getConnection();

$data = json_decode(file_get_contents("php://input"));

if(!$data) {
    sendResponse(false, null, "Datos inválidos");
    exit;
}

$vehiculo_id = $data->vehiculo_id;
$hora_salida = $data->hora_salida;

try {
    $stmt = $db->prepare("CALL registrar_salida_vehiculo(?, ?)");
    $stmt->execute([$vehiculo_id, $hora_salida]);
    
    $result = $stmt->fetch(PDO::FETCH_ASSOC);
    
    sendResponse(true, $result, "Salida registrada y factura generada");
} catch(PDOException $e) {
    sendResponse(false, null, "Error al registrar salida: " . $e->getMessage());
}
?>