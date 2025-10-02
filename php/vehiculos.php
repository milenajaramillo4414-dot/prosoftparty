<?php
include 'conexion.php';

$database = new Database();
$db = $database->getConnection();

$method = $_SERVER['REQUEST_METHOD'];

switch($method) {
    case 'GET':
        // Obtener vehículos activos
        try {
            $query = "SELECT v.*, r.hora_entrada, r.id as registro_id 
                      FROM vehiculos v 
                      INNER JOIN registros r ON v.id = r.vehiculo_id 
                      WHERE r.estado = 'activo'";
            
            $stmt = $db->prepare($query);
            $stmt->execute();
            
            $vehiculos = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode($vehiculos);
        } catch(PDOException $e) {
            sendResponse(false, null, "Error al obtener vehículos: " . $e->getMessage());
        }
        break;
        
    case 'POST':
        // Registrar entrada
        $data = json_decode(file_get_contents("php://input"));
        
        if(!$data) {
            sendResponse(false, null, "Datos inválidos");
            exit;
        }
        
        $placa = $data->placa;
        $tipo_vehiculo = $data->tipoVehiculo;
        $nombre = $data->nombre;
        $documento = $data->documento;
        $contacto = $data->contacto;
        $hora_entrada = $data->horaEntrada;
        
        try {
            $stmt = $db->prepare("CALL registrar_entrada_vehiculo(?, ?, ?, ?, ?, ?)");
            $stmt->execute([$placa, $tipo_vehiculo, $nombre, $documento, $contacto, $hora_entrada]);
            
            sendResponse(true, null, "Vehículo registrado exitosamente");
        } catch(PDOException $e) {
            sendResponse(false, null, "Error al registrar vehículo: " . $e->getMessage());
        }
        break;
        
    default:
        sendResponse(false, null, "Método no permitido");
        break;
}
?>