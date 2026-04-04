<?php
// send.php — Formulaire de contact via PHPMailer + Gmail SMTP

//  0. SESSION + ERREURS
session_start(); // ✅ Une seule fois, tout en haut
ini_set('display_errors', 0);
error_reporting(E_ALL);

//  AUTOLOAD COMPOSER
require __DIR__ . '/vendor/autoload.php';

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\SMTP;
use PHPMailer\PHPMailer\Exception;

//  1. HEADERS
header('Content-Type: application/json; charset=utf-8');

//  2. POST uniquement
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Méthode non autorisée.']);
    exit;
}

//  3. CONFIGURATION — lecture du .env
$envFile = __DIR__ . '/.env';
if (file_exists($envFile)) {
    $lines = file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    foreach ($lines as $line) {
        if (str_starts_with(trim($line), '#')) continue; // ignorer les commentaires
        if (!str_contains($line, '='))         continue; // ignorer les lignes invalides
        [$key, $value] = explode('=', $line, 2);
        $_ENV[trim($key)] = trim($value);
    }
}

define('SMTP_HOST',  $_ENV['SMTP_HOST']  ?? 'smtp.gmail.com');
define('SMTP_PORT',  (int)($_ENV['SMTP_PORT']  ?? 587));
define('SMTP_USER',  $_ENV['SMTP_USER']  ?? '');
define('SMTP_PASS',  $_ENV['SMTP_PASS']  ?? '');
define('DEST_EMAIL', $_ENV['DEST_EMAIL'] ?? '');
define('DEST_NAME',  $_ENV['DEST_NAME']  ?? 'Joan-Baez Medja');

//  4. NETTOYAGE
function clean(string $value): string {
    return htmlspecialchars(stripslashes(trim($value)), ENT_QUOTES, 'UTF-8');
}

$nom     = clean($_POST['nom']     ?? '');
$email   = clean($_POST['email']   ?? '');
$sujet   = clean($_POST['sujet']   ?? 'Message depuis le portfolio');
$message = clean($_POST['message'] ?? '');

//  5. VALIDATION
$errors = [];

if (empty($nom))                                    $errors[] = 'Le nom est obligatoire.';
if (empty($email))                                  $errors[] = "L'email est obligatoire.";
elseif (!filter_var($email, FILTER_VALIDATE_EMAIL)) $errors[] = "L'adresse email est invalide.";
if (empty($message))                                $errors[] = 'Le message est obligatoire.';
elseif (strlen($message) < 10)                      $errors[] = 'Message trop court (10 caractères min.).';

if (!empty($errors)) {
    http_response_code(422);
    echo json_encode(['success' => false, 'message' => implode(' ', $errors)]);
    exit;
}

//  6. HONEYPOT anti-spam
if (!empty($_POST['website'])) {
    http_response_code(200);
    echo json_encode(['success' => true, 'message' => 'Message envoyé !']);
    exit;
}

//  7. RATE LIMITING (3 envois max par heure, par session) 
$now    = time();
$window = 3600;
$max    = 3;

$_SESSION['contact_sends'] = array_filter(
    $_SESSION['contact_sends'] ?? [],
    fn($t) => ($now - $t) < $window
);

if (count($_SESSION['contact_sends']) >= $max) {
    http_response_code(429);
    echo json_encode([
        'success' => false,
        'message' => 'Trop de messages envoyés. Réessayez dans une heure.'
    ]);
    exit;
}

//  8. ENVOI PHPMAILER
$mail = new PHPMailer(true);

try {
    // Config SMTP
    $mail->isSMTP();
    $mail->Host       = SMTP_HOST;
    $mail->SMTPAuth   = true;
    $mail->Username   = SMTP_USER;
    $mail->Password   = SMTP_PASS;
    $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
    $mail->Port       = SMTP_PORT;
    $mail->CharSet    = 'UTF-8';

    // Expéditeur / destinataire
    $mail->setFrom(SMTP_USER, DEST_NAME . ' Portfolio');
    $mail->addAddress(DEST_EMAIL, DEST_NAME);
    $mail->addReplyTo($email, $nom);

    // Contenu
    $mail->isHTML(true);
    $mail->Subject = '[Portfolio] ' . $sujet;

    // ✅ HTML de l'email corrigé — balises <p> bien ouvertes et fermées
    $mail->Body = "
    <div style='font-family:monospace;max-width:600px;margin:0 auto;background:#0D1117;
                color:#F0F6FC;padding:2rem;border-radius:8px;border:1px solid #161B22'>
        <h2 style='color:#388BFD;margin-top:0'>Nouveau message — Portfolio</h2>
        <hr style='border-color:#161B22;margin:1rem 0'>
        <p><strong style='color:#F0F6FC'>Nom :</strong>
           <span style='color:#8B949E'>{$nom}</span></p>
        <p><strong style='color:#F0F6FC'>Email :</strong>
           <span style='color:#8B949E'>{$email}</span></p>
        <p><strong style='color:#F0F6FC'>Sujet :</strong>
           <span style='color:#8B949E'>{$sujet}</span></p>
        <hr style='border-color:#161B22;margin:1rem 0'>
        <p><strong style='color:#F0F6FC'>Message :</strong></p>
        <p style='color:#8B949E;line-height:1.7;white-space:pre-wrap'>{$message}</p>
        <hr style='border-color:#161B22;margin:1rem 0'>
        <p style='color:#30363D;font-size:0.8rem'>
            Envoyé le " . date('d/m/Y à H:i') . " · Portfolio JB
        </p>
    </div>";

    // Fallback texte brut
    $mail->AltBody = "Nom: {$nom}\nEmail: {$email}\nSujet: {$sujet}\n\n{$message}";

    $mail->send();

    // Enregistrer l'envoi après succès
    $_SESSION['contact_sends'][] = $now;

    http_response_code(200);
    echo json_encode([
        'success' => true,
        'message' => "Merci {$nom} ! Votre message a bien été envoyé. Je vous répondrai très bientôt."
    ]);

} catch (Exception $e) {
    error_log(
        '[Portfolio ' . date('Y-m-d H:i:s') . ']'
        . ' PHPMailer error: ' . $mail->ErrorInfo
        . ' | IP: ' . ($_SERVER['REMOTE_ADDR'] ?? 'unknown')
    );
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => "Erreur lors de l'envoi. Contactez-moi directement : " . DEST_EMAIL
    ]);
}
