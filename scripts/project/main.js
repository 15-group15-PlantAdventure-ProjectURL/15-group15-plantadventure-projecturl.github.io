// 一打開連結就從「場景 1」（植子歷險記標題頁）開始
const START_LAYOUT = "場景 1";
runOnStartup(async runtime =>
{
    runtime.addEventListener("beforeprojectstart", () =>
    {
        if (runtime.layout.name !== START_LAYOUT)
            runtime.goToLayout(START_LAYOUT);
    });
});

runOnStartup(async runtime =>
{
    runtime.addEventListener("beforeprojectstart", () =>
    {
        StartCardGame(runtime);
    });
});


function StartCardGame(runtime)
{
    const FAMILY_NAME = "Card";
    const SCORE_TEXT_NAME = "Text";

    const BACK_ANIMATION = "Animation 1";   // 背面
    const FRONT_ANIMATION = "Animation 2";  // 正面

    const MATCH_SCORE = 10;       // 配对成功 +10（配对失败不扣分）
    const FLIP_BACK_DELAY = 800;  // 配对失败 0.8 秒后盖回

    // 全部卡牌配对完成后，显示「下一關」按钮
    const NEXT_BUTTON_NAME = "下一關";

    // 在「總測驗2」达到 40 分，自动跳到「總測驗通關」
    const AUTO_JUMP_FROM = "總測驗2";
    const AUTO_JUMP_TO = "總測驗通關";
    const AUTO_JUMP_SCORE = 40;
    const AUTO_JUMP_DELAY = 800;  // 先停 0.8 秒让玩家看到最后一组配对

    const cardFamily = runtime.objects[FAMILY_NAME];
    const scoreObject = runtime.objects[SCORE_TEXT_NAME];
    const nextButtonObject = runtime.objects[NEXT_BUTTON_NAME];

    if (!cardFamily)
    {
        console.error("找不到 Card Family");
        return;
    }

    if (!scoreObject)
    {
        console.error("找不到 Text 文字物件");
        return;
    }

    if (!nextButtonObject)
        console.error("找不到「下一關」物件，请确认物件名称");

    let firstCard = null;
    let secondCard = null;
    let isChecking = false;


    function UpdateScore()
    {
        const scoreText = scoreObject.getFirstInstance();

        if (scoreText)
            scoreText.text = "分數：" + runtime.globalVars.Score4;
    }

    function SetNextButtonVisible(visible)
    {
        if (!nextButtonObject)
            return;

        for (const button of nextButtonObject.getAllInstances())
            button.isVisible = visible;
    }

    // 检查目前画面上的卡牌是否全部配对完成
    function AllCardsMatched()
    {
        const cards = cardFamily.getAllInstances();

        return cards.length > 0 &&
            cards.every(card => card.instVars.IsMatched);
    }

    function FlipFront(card)
    {
        card.setAnimation(FRONT_ANIMATION, "beginning");
        card.instVars.IsFaceUp2 = true;
    }

    function FlipBack(card)
    {
        if (!card)
            return;

        card.setAnimation(BACK_ANIMATION, "beginning");
        card.instVars.IsFaceUp2 = false;
    }

    // 每次进入 Layout（包含重新开始）都重置状态、分数与按钮
    function ResetGame()
    {
        firstCard = null;
        secondCard = null;
        isChecking = false;

        runtime.globalVars.Score4 = 0;
        SetNextButtonVisible(false);
        UpdateScore();
    }

    for (const layout of runtime.getAllLayouts())
        layout.addEventListener("afterlayoutstart", ResetGame);


    runtime.addEventListener("pointerdown", event =>
    {
        if (isChecking)
            return;

        const cards = cardFamily.getAllInstances();

        // 由上到下检查，卡牌重叠时点到最上面那张
        cards.sort((a, b) =>
            (b.layer.index - a.layer.index) || (b.zIndex - a.zIndex));

        let clickedCard = null;

        for (const card of cards)
        {
            const position = card.layer.cssPxToLayer(
                event.clientX,
                event.clientY
            );

            if (card.containsPoint(position[0], position[1]))
            {
                clickedCard = card;
                break;
            }
        }

        if (!clickedCard)
            return;

        console.log("點擊卡牌：", clickedCard.objectType.name,
            "PairID2 =", clickedCard.instVars.PairID2);

        // 已配对成功的卡不能再点
        if (clickedCard.instVars.IsMatched)
            return;

        // 同一张卡连点两次不算
        if (clickedCard === firstCard)
            return;

        FlipFront(clickedCard);

        if (firstCard === null)
        {
            firstCard = clickedCard;
            return;
        }

        secondCard = clickedCard;
        CheckMatch();
    });


    function CheckMatch()
    {
        isChecking = true;

        const firstPairID = Number(firstCard.instVars.PairID2);
        const secondPairID = Number(secondCard.instVars.PairID2);

        console.log("配對檢查：", firstPairID, secondPairID);

        if (firstPairID > 0 && firstPairID === secondPairID)
            MatchSuccess();
        else
            MatchFailure();
    }


    // 配对成功：两张卡保持翻开，+10 分
    function MatchSuccess()
    {
        firstCard.instVars.IsMatched = true;
        secondCard.instVars.IsMatched = true;

        runtime.globalVars.Score4 += MATCH_SCORE;
        UpdateScore();

        firstCard = null;
        secondCard = null;

        // 「總測驗2」达到 40 分：自动跳到「總測驗通關」
        if (runtime.layout.name === AUTO_JUMP_FROM &&
            runtime.globalVars.Score4 >= AUTO_JUMP_SCORE)
        {
            // 保持 isChecking = true，跳转前玩家不能再点
            setTimeout(() =>
            {
                runtime.goToLayout(AUTO_JUMP_TO);
            }, AUTO_JUMP_DELAY);

            return;
        }

        // 全部卡牌配对完成：显示「下一關」
        if (AllCardsMatched())
        {
            console.log("全部配對完成，顯示下一關");
            SetNextButtonVisible(true);
        }

        isChecking = false;
    }


    // 配对失败：不扣分，0.8 秒后两张卡自动盖回
    function MatchFailure()
    {
        const cardA = firstCard;
        const cardB = secondCard;

        setTimeout(() =>
        {
            FlipBack(cardA);
            FlipBack(cardB);

            firstCard = null;
            secondCard = null;
            isChecking = false;

        }, FLIP_BACK_DELAY);
    }

    console.log("翻牌配對遊戲已啟動");
}