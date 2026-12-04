import 'dart:io';

import 'package:flutter/services.dart' show rootBundle;

// 앱 속 작은 서버: 앱에 넣은 게임 파일(assets/www)을 http://localhost 로 내준다.
// 왜 서버인가: 게임은 ES 모듈과 import map 을 쓰는데, 안드로이드 웹뷰는 file:// 에서 모듈 스크립트를 막는다.
const gamePort = 8080;
const gameRoot = 'assets/www';

// 웹뷰가 열 게임 주소
Uri gameUri([int port = gamePort]) => Uri.parse('http://localhost:$port/index.html');

// 주소 경로 → 앱 에셋 경로 ("/" 는 index.html, ".." 로 assets 밖을 넘보지 못하게)
String? assetPathFor(String urlPath) {
  final clean = Uri.decodeFull(urlPath).replaceFirst(RegExp(r'^/+'), '');
  if (clean.split('/').contains('..')) return null;
  return '$gameRoot/${clean.isEmpty ? 'index.html' : clean}';
}

// 파일 종류. 모듈 스크립트는 자바스크립트 종류로 와야 브라우저가 실행한다
ContentType contentTypeFor(String path) {
  final ext = path.split('.').last.toLowerCase();
  return switch (ext) {
    'html' => ContentType.html,
    'js' || 'mjs' => ContentType('text', 'javascript', charset: 'utf-8'),
    'css' => ContentType('text', 'css', charset: 'utf-8'),
    'json' => ContentType.json,
    'glb' => ContentType('model', 'gltf-binary'),
    'png' => ContentType('image', 'png'),
    'jpg' || 'jpeg' => ContentType('image', 'jpeg'), // 첫 화면 4컷 만화 그림
    _ => ContentType.binary,
  };
}

// 서버는 앱이 살아 있는 동안 하나만 띄운다 (화면을 다시 만들 때 또 띄우면 포트가 겹쳐 오류가 난다)
HttpServer? _server;

Future<void> startGameServer() async {
  if (_server != null) return;
  final server = await HttpServer.bind(InternetAddress.loopbackIPv4, gamePort);
  _server = server;
  server.listen((request) async {
    final res = request.response;
    final path = assetPathFor(request.uri.path);
    try {
      if (path == null) throw const FileSystemException('허용하지 않는 경로');
      final data = await rootBundle.load(path);
      res.headers.contentType = contentTypeFor(path);
      res.add(data.buffer.asUint8List(data.offsetInBytes, data.lengthInBytes));
    } catch (_) {
      res.statusCode = HttpStatus.notFound;
    }
    await res.close();
  });
}
