import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:haenyeo_app/game_server.dart';

void main() {
  test('게임 주소는 앱 속 서버의 index.html', () {
    expect(gameUri().toString(), 'http://localhost:8080/index.html');
    expect(gameUri(9000).port, 9000);
  });

  test('주소 경로를 앱 에셋 경로로 바꾸고, assets 밖은 막는다', () {
    expect(assetPathFor('/'), 'assets/www/index.html');
    expect(assetPathFor('/src/main.js'), 'assets/www/src/main.js');
    expect(assetPathFor('/public/models/boss/1mr.bull.glb'), 'assets/www/public/models/boss/1mr.bull.glb');
    expect(assetPathFor('/%ED%95%B4%EB%85%80.txt'), 'assets/www/해녀.txt');
    expect(assetPathFor('/../pubspec.yaml'), isNull);
  });

  test('모듈 스크립트는 자바스크립트 종류로 내준다', () {
    expect(contentTypeFor('a/main.js').mimeType, 'text/javascript');
    expect(contentTypeFor('index.html').mimeType, ContentType.html.mimeType);
    expect(contentTypeFor('style.css').mimeType, 'text/css');
    expect(contentTypeFor('x.glb').mimeType, 'model/gltf-binary');
    expect(contentTypeFor('public/story/cut1.jpg').mimeType, 'image/jpeg');
    expect(contentTypeFor('x.bin').mimeType, ContentType.binary.mimeType);
  });
}
