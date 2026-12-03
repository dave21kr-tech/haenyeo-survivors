import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'brand.dart';
import 'game_page.dart';

// 할망 해녀 서바이벌 앱: 웹 게임(저장소 루트)을 웹뷰로 감싼 껍데기.
// 게임 파일은 `npm run app:www` 로 assets/www 에 복사해 앱에 넣는다.
void main() {
  WidgetsFlutterBinding.ensureInitialized();
  // 게임 화면을 넓게 쓰려고 상태 표시줄·내비게이션 막대를 숨긴다 (가장자리를 쓸면 잠깐 나온다)
  SystemChrome.setEnabledSystemUIMode(SystemUiMode.immersiveSticky);
  runApp(const HaenyeoApp());
}

class HaenyeoApp extends StatelessWidget {
  const HaenyeoApp({super.key});

  @override
  Widget build(BuildContext context) {
    return const MaterialApp(
      title: Brand.name,
      debugShowCheckedModeBanner: false,
      home: GamePage(),
    );
  }
}
