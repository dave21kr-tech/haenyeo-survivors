import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';

import 'brand.dart';
import 'game_server.dart';

// 게임 화면: 앱 속 서버를 띄운 뒤 웹뷰로 게임을 연다. 불러오는 중 · 오류 상태를 함께 보여 준다.
class GamePage extends StatefulWidget {
  const GamePage({super.key});

  @override
  State<GamePage> createState() => _GamePageState();
}

enum _Status { loading, ready, error }

class _GamePageState extends State<GamePage> {
  _Status _status = _Status.loading;
  String _detail = '';
  WebViewController? _web;

  @override
  void initState() {
    super.initState();
    _start();
  }

  Future<void> _start() async {
    setState(() => _status = _Status.loading);
    try {
      await startGameServer();
      final web = WebViewController()
        ..setJavaScriptMode(JavaScriptMode.unrestricted)
        ..setBackgroundColor(const Color(0xFFBFE3F0))
        ..setNavigationDelegate(
          NavigationDelegate(
            onPageFinished: (_) => mounted ? setState(() => _status = _Status.ready) : null,
            onWebResourceError: (error) {
              // 게임 페이지 자체를 못 열었을 때만 오류 화면 (모델 하나 실패는 게임이 직접 알려 준다)
              if (error.isForMainFrame ?? false) _fail(error.description);
            },
          ),
        );
      await web.loadRequest(gameUri());
      if (mounted) setState(() => _web = web);
    } catch (e) {
      _fail('$e');
    }
  }

  void _fail(String detail) {
    if (!mounted) return;
    setState(() {
      _status = _Status.error;
      _detail = detail;
    });
  }

  @override
  Widget build(BuildContext context) {
    final web = _web;
    return Scaffold(
      backgroundColor: const Color(0xFFBFE3F0), // 게임 하늘색과 같게 해 깜빡임을 줄인다
      body: Stack(
        children: [
          if (web != null && _status != _Status.error) WebViewWidget(controller: web),
          if (_status == _Status.loading) const _Loading(),
          if (_status == _Status.error) _Error(detail: _detail, onRetry: _start),
        ],
      ),
    );
  }
}

class _Loading extends StatelessWidget {
  const _Loading();

  @override
  Widget build(BuildContext context) {
    return const ColoredBox(
      color: Color(0xFFBFE3F0),
      child: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            CircularProgressIndicator(color: Color(0xFFF08A2C)),
            SizedBox(height: 16),
            Text(Brand.loading, style: TextStyle(fontSize: 16, color: Color(0xFF1F3440))),
          ],
        ),
      ),
    );
  }
}

class _Error extends StatelessWidget {
  const _Error({required this.detail, required this.onRetry});

  final String detail;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Text(Brand.serverError, style: TextStyle(fontSize: 18, color: Color(0xFFC8443A))),
            const SizedBox(height: 8),
            Text(detail, textAlign: TextAlign.center),
            const SizedBox(height: 16),
            FilledButton(onPressed: onRetry, child: const Text(Brand.retry)),
          ],
        ),
      ),
    );
  }
}
