"""本地样式校验用的 mock 后端，不参与业务。"""
import json
import sys
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import urlparse

USER = {"sysUserId": 1, "username": "zhangwei", "displayName": "张伟", "role": "teacher"}


def build_exam(with_result: bool) -> dict:
    def q(pid, qid, **kw):
        base = {"paperQuestionId": pid, "questionId": qid, **kw}
        if with_result:
            base.setdefault("isCorrect", 1)
            base.setdefault("earnedScore", base.get("score", 0))
        return base

    return {
        "examRecordId": 9001,
        "paperId": 1,
        "title": "高等数学 期末模拟卷（一）",
        "description": "覆盖极限、导数、级数与线性代数基础",
        "subject": "高等数学",
        "status": "submitted" if with_result else "doing",
        "totalScore": 50,
        "score": 44,
        "startedAt": "2026-12-02 09:00:00",
        "submittedAt": "2026-12-02 10:24:11" if with_result else None,
        "parts": [
            {
                "paperPartId": 1,
                "title": "一、单项选择题",
                "instruction": "每题 4 分，共 8 分",
                "questions": [
                    q(
                        101, 1, type="choice", choiceMode="single", score=4,
                        stem="设函数 f(x) 在 x=0 处连续，且 f(0)=1，则极限 lim(x→0) f(x) 的值为（　）。",
                        options=[
                            {"key": "A", "content": "0"},
                            {"key": "B", "content": "1"},
                            {"key": "C", "content": "不存在"},
                            {"key": "D", "content": "无法确定"},
                        ],
                        answer=["B"],
                        analysis="连续的定义要求函数在该点的极限值等于函数值，故 lim(x→0) f(x) = f(0) = 1。",
                    ),
                    q(
                        102, 2, type="choice", choiceMode="single", score=4,
                        stem="下列级数中收敛的是（　）。",
                        options=[
                            {"key": "A", "content": "∑ 1/n"},
                            {"key": "B", "content": "∑ 1/n²"},
                            {"key": "C", "content": "∑ (-1)ⁿ"},
                            {"key": "D", "content": "∑ n"},
                        ],
                        answer=["B"],
                        analysis="p 级数 ∑ 1/n^p 在 p>1 时收敛，p=2 满足条件。",
                    ),
                ],
            },
            {
                "paperPartId": 2,
                "title": "二、填空题",
                "instruction": "每题 5 分，共 10 分",
                "questions": [
                    q(201, 3, type="blank", score=5, blankCount=1,
                      stem="函数 y = x³ 在点 x = 1 处的导数值为 ______。", answer=["3"],
                      analysis="y' = 3x²，代入 x=1 得 3。"),
                    q(202, 4, type="blank", score=5, blankCount=1,
                      stem="若矩阵 A 为 3 阶方阵且 |A| = 2，则 |2A| = ______。", answer=["16"],
                      analysis="n 阶方阵有 |kA| = kⁿ|A|，故 |2A| = 2³ × 2 = 16。"),
                ],
            },
            {
                "paperPartId": 3,
                "title": "三、判断题",
                "instruction": "每题 3 分，共 6 分",
                "questions": [
                    q(301, 5, type="judge", score=3, stem="若函数在某点可导，则它在该点一定连续。",
                      answer=True, analysis="可导必连续，反之不成立。"),
                    q(302, 6, type="judge", score=3, stem="两个无穷小的和一定是无穷小。",
                      answer=True, analysis="有限个无穷小之和仍为无穷小。"),
                ],
            },
            {
                "paperPartId": 4,
                "title": "四、简答题",
                "instruction": "每题 10 分，共 10 分",
                "questions": [
                    q(
                        401, 7, type="short_answer", score=10,
                        stem="叙述拉格朗日中值定理的条件与结论，并说明其几何意义。",
                        referenceAnswer="设 f(x) 在 [a,b] 上连续、在 (a,b) 内可导，则存在 ξ∈(a,b) 使 f'(ξ) = [f(b)-f(a)]/(b-a)。几何意义：曲线上至少有一点的切线平行于割线 AB。",
                        scoringPoints=["写全连续与可导两个条件", "结论表达式正确", "几何意义表述准确"],
                    )
                ],
            },
            {
                "paperPartId": 5,
                "title": "五、综合题",
                "instruction": "共 12 分",
                "questions": [
                    q(
                        501, 8, type="comprehensive", score=12,
                        stem="阅读下列材料，回答问题。",
                        material="某工厂生产某种产品，总成本 C(x) = x² + 40x + 100（元），其中 x 为产量（件），销售收入 R(x) = 100x - x²（元）。",
                        subQuestions=[
                            {"stem": "写出利润函数 L(x)。", "answer": "L(x) = -2x² + 60x - 100", "score": 6},
                            {"stem": "求使利润最大的产量，并求最大利润。", "answer": "L'(x) = -4x + 60 = 0，得 x = 15，最大利润 L(15) = 350 元。", "score": 6},
                        ],
                        referenceAnswer="见各小题答案。",
                    )
                ],
            },
        ],
    }


ROUTES = {
    "/v1/auth/me": USER,
    "/v1/papers/subjects": ["高等数学"],
    "/v1/papers": {"records": [], "total": 0, "pageNum": 1, "pageSize": 10},
    "/v1/wrong-questions": {"records": [], "total": 0, "pageNum": 1, "pageSize": 10},
    "/v1/favorites/folders": [],
    "/v1/favorites/questions": {"records": [], "total": 0, "pageNum": 1, "pageSize": 10},
    "/v1/ai/messages": [],
}


class Handler(BaseHTTPRequestHandler):
    def _send(self, payload):
        body = json.dumps({"code": 200, "msg": "ok", "data": payload}, ensure_ascii=False).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):  # noqa: N802
        path = urlparse(self.path).path
        if path in ROUTES:
            self._send(ROUTES[path])
        elif path.endswith("/result"):
            self._send(build_exam(True))
        elif path.endswith("/practice") or path.endswith("/preview"):
            self._send(build_exam(False))
        else:
            self._send(None)

    def do_POST(self):  # noqa: N802
        self._send(USER)

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 11801
    HTTPServer(("127.0.0.1", port), Handler).serve_forever()
