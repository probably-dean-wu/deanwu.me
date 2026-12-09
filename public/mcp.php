<?php
// The MCP server at https://deanwu.me/mcp (Model Context Protocol, https://modelcontextprotocol.io). An AI agent
// connects to it to read this website: the list of pages, any page as Markdown, and how to contact Dean. It only
// reads the Markdown copies the build wrote next to this file. It never writes anything, keeps no state between
// requests and needs no account, so any website or agent may call it.
//
// .htaccess sends /mcp here. Its card, which tells agents where it is and what it speaks, is the static file
// /.well-known/mcp/server-card.json. Both are written from src/site.js by scripts/prerender.mjs, which also puts
// the site's details into this file in place of the JSON below.
//
// It answers two generations of MCP over the "Streamable HTTP" transport, always with plain JSON (no streams):
//   2026-07-28 and later: each request carries its protocol version in _meta and in headers, with no handshake.
//   2025-03-26 to 2025-11-25: the client starts with `initialize`. No session ID is issued, so none is needed.

declare(strict_types=1);
ini_set('display_errors', '0');
header_remove('X-Powered-By');

$siteJson = <<<'JSON'
{"SITE_FROM_BUILD": true}
JSON;
$site = json_decode($siteJson, true);
// The tools and capabilities are sent on exactly as written. (As PHP arrays, an empty {} would come out as [].)
$asWritten = json_decode($siteJson);
$tools = $asWritten->tools ?? [];
$capabilities = $asWritten->server->capabilities ?? null;

const MAX_BODY_BYTES = 65536;
const FIRST_MODERN_VERSION = '2026-07-28';

// Answers and stops. A body is sent as JSON; 202 and 204 have none.
function respond(int $status, ?array $body = null): void
{
    http_response_code($status);
    if ($body !== null) {
        header('Content-Type: application/json');
        echo json_encode($body, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    }
    exit;
}

function error_response($id, int $code, string $message, ?array $data = null): array
{
    $error = ['code' => $code, 'message' => $message];
    if ($data !== null) {
        $error['data'] = $data;
    }
    return ['jsonrpc' => '2.0', 'id' => $id, 'error' => $error];
}

// A request header, or null if it was not sent. PHP names MCP-Protocol-Version HTTP_MCP_PROTOCOL_VERSION.
function request_header(string $name): ?string
{
    $value = $_SERVER['HTTP_' . strtoupper(str_replace('-', '_', $name))] ?? null;
    return is_string($value) ? $value : null;
}

// Mcp-Name may arrive as =?base64?...?= when the name isn't plain ASCII.
function decode_header_value(?string $value): ?string
{
    if ($value !== null && preg_match('/^=\?base64\?(.*)\?=$/', $value, $match)) {
        $decoded = base64_decode($match[1], true);
        return $decoded === false ? null : $decoded;
    }
    return $value;
}

function is_modern_version(string $version): bool
{
    return strcmp($version, FIRST_MODERN_VERSION) >= 0;
}

function text_result(string $text, bool $isError = false): array
{
    return ['content' => [['type' => 'text', 'text' => $text]], 'isError' => $isError];
}

function call_tool(array $site, $name, $arguments): array
{
    $json = function ($value): string {
        return json_encode($value, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    };
    if (!is_array($arguments)) {
        return text_result('The arguments must be an object.', true);
    }
    switch ($name) {
        case 'list_pages':
            return text_result($json($site['pageList']));
        case 'get_contact_details':
            return text_result($json($site['contact']));
        case 'read_page':
            $path = $arguments['path'] ?? null;
            foreach ($site['pages'] as $page) {
                if ($page['path'] === $path) {
                    // The file name comes from the build's page list, never from the request.
                    $markdown = @file_get_contents(__DIR__ . '/' . $page['markdownFile']);
                    return $markdown === false
                        ? text_result("Could not read the page at $path. Try again later.", true)
                        : text_result($markdown);
                }
            }
            $shown = is_string($path) ? $path : json_encode($path);
            return text_result("There is no page at $shown. Call list_pages to see the pages.", true);
    }
    return [];
}

// --- The HTTP request ------------------------------------------------------------------------------------------

if (!is_array($site) || isset($site['SITE_FROM_BUILD'])) {
    respond(503, error_response(null, -32603, 'This server was not set up by the build.'));
}
$server = $site['server'];
$supported = $server['protocolVersions'];
$legacyVersions = array_values(array_filter($supported, function ($v) { return !is_modern_version($v); }));
$serverInfo = ['name' => $server['name'], 'title' => $server['title'], 'version' => $server['version']];

// Everything here is public and read-only, so any website may call it from a browser.
header('Access-Control-Allow-Origin: *');
header('Cache-Control: no-store');

// Browsers send Origin. MCP servers must check it; one that isn't even a well-formed origin is refused.
$origin = request_header('Origin');
if ($origin !== null && $origin !== 'null'
    && !preg_match('~^https?://([A-Za-z0-9.-]+|\[[0-9A-Fa-f:.]+\])(:[0-9]{1,5})?$~', $origin)) {
    respond(403, error_response(null, -32600, 'Forbidden: invalid Origin header.'));
}

$httpMethod = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($httpMethod === 'OPTIONS') {
    header('Access-Control-Allow-Methods: POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Accept, Authorization, MCP-Protocol-Version, Mcp-Method, Mcp-Name, Mcp-Session-Id, Last-Event-ID');
    header('Access-Control-Max-Age: 86400');
    respond(204);
}
if ($httpMethod !== 'POST') {
    // GET opened a stream of server messages in older versions; this server has none to send.
    header('Allow: POST, OPTIONS');
    respond(405, error_response(null, -32000,
        "This is an MCP server: send JSON-RPC requests with POST. Its card is at {$server['cardUrl']}."));
}

$raw = (string) file_get_contents('php://input', false, null, 0, MAX_BODY_BYTES + 1);
if (strlen($raw) > MAX_BODY_BYTES) {
    respond(413, error_response(null, -32600, 'The request is too large.'));
}
$shape = json_decode($raw);
if (json_last_error() !== JSON_ERROR_NONE) {
    respond(400, error_response(null, -32700, 'Parse error: the body is not valid JSON.'));
}
if (!is_object($shape)) {
    respond(400, error_response(null, -32600, 'Send one JSON-RPC message per request. Batches are not supported.'));
}
$message = json_decode($raw, true);
$hasId = property_exists($shape, 'id');
$id = $message['id'] ?? null;
$validId = is_string($id) || is_int($id);
$method = $message['method'] ?? null;
if (($message['jsonrpc'] ?? null) !== '2.0' || !is_string($method) || ($hasId && !$validId)
    || (property_exists($shape, 'params') && !is_object($shape->params))) {
    respond(400, error_response($validId ? $id : null, -32600, 'Invalid JSON-RPC request.'));
}
$params = $message['params'] ?? [];

// Notifications (no id) need no answer. The only one sent here is the old `notifications/initialized`.
if (!$hasId) {
    respond(202);
}

$headerVersion = request_header('MCP-Protocol-Version');
$metaVersion = $params['_meta']['io.modelcontextprotocol/protocolVersion'] ?? null;

// --- 2026-07-28 and later: the version and method come with every request --------------------------------------

if ($metaVersion !== null || ($headerVersion !== null && is_modern_version($headerVersion))) {
    $mismatch = function (string $why) use ($id): void {
        respond(400, error_response($id, -32020, "Header mismatch: $why"));
    };
    if (!is_string($metaVersion) || $headerVersion !== $metaVersion) {
        $mismatch('the MCP-Protocol-Version header must match _meta io.modelcontextprotocol/protocolVersion.');
    }
    if (!in_array($metaVersion, $supported, true)) {
        respond(400, error_response($id, -32022, 'Unsupported protocol version',
            ['supported' => $supported, 'requested' => $metaVersion]));
    }
    if (request_header('Mcp-Method') !== $method) {
        $mismatch('the Mcp-Method header must match the method.');
    }
    if (in_array($method, ['tools/call', 'resources/read', 'prompts/get'], true)) {
        $bodyName = $params['name'] ?? $params['uri'] ?? null;
        if (!is_string($bodyName) || decode_header_value(request_header('Mcp-Name')) !== $bodyName) {
            $mismatch('the Mcp-Name header must match the name in the request.');
        }
    }

    $cacheable = ['ttlMs' => 3600000, 'cacheScope' => 'public'];
    switch ($method) {
        case 'server/discover':
            $result = [
                'supportedVersions' => $supported,
                'capabilities' => $capabilities,
                'instructions' => $server['instructions'],
            ] + $cacheable;
            break;
        case 'tools/list':
            $result = ['tools' => $tools] + $cacheable;
            break;
        case 'tools/call':
            $result = call_tool($site, $params['name'], $params['arguments'] ?? []);
            if ($result === []) {
                respond(200, error_response($id, -32602, "Unknown tool: {$params['name']}"));
            }
            break;
        default:
            respond(404, error_response($id, -32601, "Method not found: $method"));
    }
    $result['resultType'] = 'complete';
    $result['_meta'] = ['io.modelcontextprotocol/serverInfo' => $serverInfo];
    respond(200, ['jsonrpc' => '2.0', 'id' => $id, 'result' => $result]);
}

// --- 2025-03-26 to 2025-11-25: `initialize` first, then the version in a header --------------------------------

if ($headerVersion !== null && !in_array($headerVersion, $legacyVersions, true)) {
    respond(400, error_response($id, -32600, "Unsupported MCP-Protocol-Version: $headerVersion",
        ['supported' => $supported]));
}
switch ($method) {
    case 'initialize':
        // Agree to the client's version if this server speaks it, otherwise offer the newest older one.
        $requested = $params['protocolVersion'] ?? null;
        $result = [
            'protocolVersion' => in_array($requested, $legacyVersions, true) ? $requested : $legacyVersions[0],
            'capabilities' => $capabilities,
            'serverInfo' => $serverInfo,
            'instructions' => $server['instructions'],
        ];
        break;
    case 'ping':
        $result = new stdClass();
        break;
    case 'tools/list':
        $result = ['tools' => $tools];
        break;
    case 'tools/call':
        $result = call_tool($site, $params['name'] ?? null, $params['arguments'] ?? []);
        if ($result === []) {
            $name = is_string($params['name'] ?? null) ? $params['name'] : '';
            respond(200, error_response($id, -32602, "Unknown tool: $name"));
        }
        break;
    default:
        respond(200, error_response($id, -32601, "Method not found: $method"));
}
respond(200, ['jsonrpc' => '2.0', 'id' => $id, 'result' => $result]);
