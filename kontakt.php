<?php
// Anfrage-Formular sideTwo (3 Schritte, Fotos als Anhang).
// Grundlage: Yabis-Konfigurator/kontakt.php · Standard: Brain/04 Standards/Kontaktformular-Standard.md
// Läuft erst auf dem Hosting (ALL-INKL). Auf GitHub Pages gibt es kein PHP.
declare(strict_types=1);

$EMPFAENGER = 'info@sidetwo.de';
$ABSENDER   = 'info@sidetwo.de';        // Postfach der eigenen Domain (ALL-INKL) – sonst SPF-Fehler/Spam
$BETREFF    = 'Neue Anfrage über sidetwo.de';
$DANKE_SEITE = 'danke.html';
$MAX_PRO_STUNDE = 5;                    // bei Spam zuerst auf 2 senken
$SPEICHER   = __DIR__ . '/.formular-tmp';
$TOKEN_PFLICHT = false;                 // Formularseite heißt index.html – Token erst, wenn sie .php heißt
$TELEFON    = '0176 56967856';

$MAX_DATEIEN = 5;
$MAX_BYTES   = 20 * 1024 * 1024;        // zusammen; upload_max_filesize/post_max_size im KAS prüfen
$ERLAUBT = [
    'image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp',
    'image/heic' => 'heic', 'image/heif' => 'heif', 'application/pdf' => 'pdf',
];
$WORUM = ['Webseite', 'Automatisierung', 'KI-Agenten', 'Social-Media- & KI-Tools', 'Noch nicht sicher'];
$WANN  = ['So bald wie möglich', 'In den nächsten Monaten', 'Keine Eile'];
$VORHANDEN = ['Logo', 'Fotos', 'Domain', 'Alte Webseite', 'Noch nichts'];

session_start();
$istAjax = isset($_SERVER['HTTP_X_REQUESTED_WITH']);

function antwort(bool $ok, string $text, int $code = 200): void {
    global $istAjax, $DANKE_SEITE;
    if ($istAjax) {
        http_response_code($code);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => $ok, 'text' => $text], JSON_UNESCAPED_UNICODE);
    } elseif ($ok) { header('Location: ' . $DANKE_SEITE, true, 303); }
    else { http_response_code($code); header('Content-Type: text/plain; charset=utf-8'); echo $text; }
    exit;
}
// Erkannte Bots sehen „Erfolg“, nie eine Fehlermeldung
function stillSchlucken(): void { antwort(true, 'Ich melde mich persönlich bei euch.'); }

if ($_SERVER['REQUEST_METHOD'] !== 'POST') { antwort(false, 'Methode nicht erlaubt.', 405); }
// Zu große Uploads leeren $_POST komplett
if (empty($_POST) && (int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 0) {
    antwort(false, "Die Dateien sind zu groß. Bitte weniger oder kleinere Fotos anhängen oder anrufen: $TELEFON.", 413);
}

// Zeilenumbrüche raus – sonst Mail-Header-Injection
function feld(string $n, int $max = 200): string {
    $w = $_POST[$n] ?? '';
    if (!is_string($w)) { return ''; }
    return mb_substr(trim(str_replace(["\r", "\n", "\t"], ' ', $w)), 0, $max);
}
function text(string $n, int $max): string {
    $w = $_POST[$n] ?? '';
    return is_string($w) ? mb_substr(trim(str_replace("\r", '', $w)), 0, $max) : '';
}

$worum     = in_array(feld('worum', 40), $WORUM, true) ? feld('worum', 40) : '';
$gewerk    = feld('gewerk', 160);
$nachricht = text('nachricht', 2000);
$alteSeite = feld('alte_seite', 200);
$wann      = in_array(feld('wann', 40), $WANN, true) ? feld('wann', 40) : '';
$name      = feld('name', 100);
$rueckweg  = in_array(feld('rueckweg', 20), ['Rückruf', 'E-Mail'], true) ? feld('rueckweg', 20) : 'Rückruf';
$telefon   = feld('telefon', 50);
$email     = feld('email', 150);
$datenschutz = feld('datenschutz', 5) === 'ja';
$vorhanden = [];
foreach ((array)($_POST['vorhanden'] ?? []) as $v) {
    if (is_string($v) && in_array($v, $VORHANDEN, true) && !in_array($v, $vorhanden, true)) { $vorhanden[] = $v; }
}

// 1 – Honigtopf
if (feld('webseite') !== '') { stillSchlucken(); }
// 2 – Zeitprüfung
$ts = (int)($_POST['ts'] ?? 0);
if ($ts > 0 && (time() - $ts) < 3) { stillSchlucken(); }
// 3 – Sitzungstoken
if ($TOKEN_PFLICHT) {
    $token = feld('token', 64);
    if (empty($_SESSION['form_token']) || !hash_equals($_SESSION['form_token'], $token)) { stillSchlucken(); }
}
// 4 – Ratenbremse: IP nur gehasht, Löschung nach 1 Stunde
function rateLimit(string $ordner, int $max): bool {
    if (!is_dir($ordner)) {
        @mkdir($ordner, 0700, true);
        @file_put_contents($ordner . '/.htaccess', "Require all denied\n");
    }
    $datei = $ordner . '/' . hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '0') . date('YmdH')) . '.cnt';
    foreach (glob($ordner . '/*.cnt') ?: [] as $alt) {
        if (filemtime($alt) < time() - 3600) { @unlink($alt); }
    }
    $n = (int)@file_get_contents($datei);
    if ($n >= $max) { return false; }
    @file_put_contents($datei, (string)($n + 1), LOCK_EX);
    return true;
}
// 5 – Inhaltsfilter (kein Ein-Wort-Filter: Auswahl und Gewerk geben genug Zusammenhang)
$alles = mb_strtolower($name . ' ' . $gewerk . ' ' . $nachricht);
if (preg_match_all('~https?://|www\.~i', $alles) > 1) { stillSchlucken(); }
if (preg_match('~\[url|<a\s+href~i', $alles)) { stillSchlucken(); }
foreach (['seo service', 'guest post', 'backlink', 'crypto', 'casino', 'viagra', 'binary option', 'loan offer', 'bitcoin'] as $w) {
    if (str_contains($alles, $w)) { stillSchlucken(); }
}

// Prüfung
$fehler = [];
if ($worum === '')  $fehler[] = 'Bitte wählt aus, worum es geht.';
if ($gewerk === '') $fehler[] = 'Bitte nennt kurz euren Betrieb.';
if ($name === '')   $fehler[] = 'Bitte gebt euren Namen an.';
if ($rueckweg === 'Rückruf' && $telefon === '') $fehler[] = 'Für den Rückruf brauche ich eure Telefonnummer.';
if ($rueckweg === 'E-Mail' && $email === '')    $fehler[] = 'Für eine Antwort per E-Mail brauche ich eure E-Mail-Adresse.';
if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) $fehler[] = 'Die E-Mail-Adresse sieht nicht richtig aus.';
if (!$datenschutz)  $fehler[] = 'Bitte stimmt der Datenschutzerklärung zu.';

// Anhänge prüfen
$anhaenge = [];
$dateien = $_FILES['fotos'] ?? null;
if (is_array($dateien) && is_array($dateien['name'] ?? null)) {
    $summe = 0;
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    foreach ($dateien['name'] as $i => $original) {
        $err = (int)($dateien['error'][$i] ?? UPLOAD_ERR_NO_FILE);
        if ($err === UPLOAD_ERR_NO_FILE) { continue; }
        if ($err === UPLOAD_ERR_INI_SIZE || $err === UPLOAD_ERR_FORM_SIZE) { $fehler[] = 'Eine Datei ist zu groß.'; break; }
        if ($err !== UPLOAD_ERR_OK || !is_uploaded_file($dateien['tmp_name'][$i])) { $fehler[] = 'Eine Datei konnte nicht hochgeladen werden.'; break; }
        if (count($anhaenge) >= $MAX_DATEIEN) { $fehler[] = "Bitte höchstens $MAX_DATEIEN Dateien anhängen."; break; }
        $mime = (string)$finfo->file($dateien['tmp_name'][$i]);
        if (!isset($ERLAUBT[$mime])) { $fehler[] = 'Bitte nur Fotos (JPG, PNG, WebP, HEIC) oder PDF anhängen.'; break; }
        $summe += (int)$dateien['size'][$i];
        if ($summe > $MAX_BYTES) { $fehler[] = 'Die Dateien sind zusammen größer als 20 MB.'; break; }
        $basis = preg_replace('~[^A-Za-z0-9_-]+~', '-', pathinfo((string)$original, PATHINFO_FILENAME)) ?: 'datei';
        $anhaenge[] = ['name' => mb_substr(trim($basis, '-'), 0, 60) . '.' . $ERLAUBT[$mime], 'mime' => $mime, 'pfad' => $dateien['tmp_name'][$i]];
    }
}
if ($fehler) { antwort(false, implode(' ', array_unique($fehler)), 422); }

if (!rateLimit($SPEICHER, $MAX_PRO_STUNDE)) {
    antwort(false, "Es wurden bereits mehrere Anfragen gesendet. Bitte später erneut versuchen oder anrufen: $TELEFON.", 429);
}

// Mailtext
$zeilen = [
    'Worum'       => $worum,
    'Betrieb'     => $gewerk,
    'Name'        => $name,
    'Rückmeldung' => $rueckweg,
    'Telefon'     => $telefon,
    'E-Mail'      => $email,
    'Vorhanden'   => implode(', ', $vorhanden),
    'Jetzige Seite' => $alteSeite,
    'Bis wann'    => $wann,
    'Anhänge'     => $anhaenge ? count($anhaenge) . ' Datei(en)' : '',
];
$text = "Neue Anfrage über sidetwo.de\n" . str_repeat('-', 40) . "\n\n";
foreach ($zeilen as $k => $v) { if ($v !== '') { $text .= str_pad($k . ':', 16) . $v . "\n"; } }
if ($nachricht !== '') { $text .= "\nWas die Seite können soll:\n" . $nachricht . "\n"; }
$text .= "\n" . str_repeat('-', 40) . "\nGesendet am " . date('d.m.Y \u\m H:i') . " Uhr\n";

$header = ['From: ' . mb_encode_mimeheader('Webseite sideTwo') . ' <' . $ABSENDER . '>', 'MIME-Version: 1.0'];
if ($email !== '') { $header[] = 'Reply-To: ' . mb_encode_mimeheader($name) . ' <' . $email . '>'; }

if ($anhaenge) {
    $grenze = 'sidetwo-' . bin2hex(random_bytes(12));
    $header[] = 'Content-Type: multipart/mixed; boundary="' . $grenze . '"';
    $inhalt = "--$grenze\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n"
            . chunk_split(base64_encode($text)) . "\r\n";
    foreach ($anhaenge as $a) {
        $inhalt .= "--$grenze\r\nContent-Type: {$a['mime']}; name=\"{$a['name']}\"\r\nContent-Transfer-Encoding: base64\r\n"
                 . "Content-Disposition: attachment; filename=\"{$a['name']}\"\r\n\r\n"
                 . chunk_split(base64_encode((string)file_get_contents($a['pfad']))) . "\r\n";
    }
    $inhalt .= "--$grenze--\r\n";
} else {
    $header[] = 'Content-Type: text/plain; charset=UTF-8';
    $header[] = 'Content-Transfer-Encoding: 8bit';
    $inhalt = $text;
}

$betreff = $BETREFF . ($worum !== '' ? ': ' . $worum : '') . ($gewerk !== '' ? ' – ' . $gewerk : '');
$ok = @mail($EMPFAENGER, mb_encode_mimeheader($betreff), $inhalt, implode("\r\n", $header), '-f' . $ABSENDER);
unset($_SESSION['form_token']);   // kein Doppelversand

if (!$ok) { antwort(false, "Die Anfrage konnte gerade nicht gesendet werden. Ruft mich bitte an: $TELEFON.", 500); }
antwort(true, $rueckweg === 'E-Mail' ? 'Ich antworte euch per E-Mail.' : 'Ich rufe euch zurück.');
