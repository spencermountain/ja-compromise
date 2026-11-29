// lines that have been fixed, moved here from tests/_hmm/tagger.hmm.js by `pnpm spec:promote`
import test from 'tape'
import nlp from '../../_lib.js'
import { checkSpec } from 'compromise/shared'
nlp.plugin(checkSpec)
const here = '[tagger/spec] '

// one sentence per line, with one tag for each term, then its english translation.
// every line here passes - a failing line is a regression.
//
// the terms are the tokenizer's own, by the rules in ./gold/segmentation.js -
//  a particle, the copula, さん and a counter are each their own term (七|時, 四|人),
//  and a て-form and its helper verb are two terms (読んで|います).
//
// base tags only:
//  - Noun: nouns, pronouns (私, これ, ここ), さん, counters (時, 円, 人) and seasons
//  - Vb: every verb form, and the copula (です, でした, でしょう, ではありません)
//  - Adj: い-adjectives in any tense (高い, 高かった) and な-adjective stems (静か) - their な is a Particle
//  - Adv: adverbs, and the adverb-form of an adjective (早く, 静かに)
//  - Particle: every particle - は が を に で と の も から まで, and sentence-final か
//  - Det: この, その, あの     - Val: numbers     - Date: 今日, 来週, 月曜日, 毎朝 ...
//  - QuestionWord: 何, 誰, どこ, いつ, いくら, どう, どんな, どれ, なぜ, どうして
//  - in the negation section, a negated verb is Vb|Negative and a negated adjective is Adj|Negative
const spec = `
# at home
私は毎朝六時に起きます。 {Noun,Particle,Date,Val,Noun,Particle,Vb} # I get up at six every morning.
母は台所で朝ご飯を作ります。 {Noun,Particle,Noun,Particle,Noun,Particle,Vb} # My mother makes breakfast in the kitchen.
父は新聞を読んでいます。 {Noun,Particle,Noun,Particle,Vb,Vb} # My father is reading the newspaper.
猫がソファの上で寝ています。 {Noun,Particle,Noun,Particle,Noun,Particle,Vb,Vb} # The cat is sleeping on the sofa.
私は毎晩お風呂に入ります。 {Noun,Particle,Date,Noun,Particle,Vb} # I take a bath every night.
窓を開けます。 {Noun,Particle,Vb} # I open the window.
妹は自分の部屋を掃除します。 {Noun,Particle,Noun,Particle,Noun,Particle,Vb} # My younger sister cleans her own room.
テーブルの上に鍵があります。 {Noun,Particle,Noun,Particle,Noun,Particle,Vb} # The keys are on the table.
冷蔵庫の中に牛乳があります。 {Noun,Particle,Noun,Particle,Noun,Particle,Vb} # There is milk in the fridge.
私の家は駅の近くです。 {Noun,Particle,Noun,Particle,Noun,Particle,Noun,Vb} # My house is near the station.
庭に大きい木があります。 {Noun,Particle,Adj,Noun,Particle,Vb} # There is a big tree in the garden.
兄は二階で寝ています。 {Noun,Particle,Val,Noun,Particle,Vb,Vb} # My older brother is sleeping upstairs.
洗濯物を外に干します。 {Noun,Particle,Noun,Particle,Vb} # I hang the laundry outside.
毎日皿を洗います。 {Date,Noun,Particle,Vb} # I wash the dishes every day.
電気を消します。 {Noun,Particle,Vb} # I turn off the light.
この椅子は古いです。 {Det,Noun,Particle,Adj,Vb} # This chair is old.
玄関で靴を脱ぎます。 {Noun,Particle,Noun,Particle,Vb} # I take off my shoes at the entrance.
祖母はテレビを見ています。 {Noun,Particle,Noun,Particle,Vb,Vb} # My grandmother is watching television.
ベッドの下に箱があります。 {Noun,Particle,Noun,Particle,Noun,Particle,Vb} # There is a box under the bed.
私は夜十一時に寝ます。 {Noun,Particle,Noun,Val,Noun,Particle,Vb} # I go to bed at eleven at night.
台所はとてもきれいです。 {Noun,Particle,Adv,Adj,Vb} # The kitchen is very clean.
弟は歯を磨いています。 {Noun,Particle,Noun,Particle,Vb,Vb} # My younger brother is brushing his teeth.
部屋の壁は白いです。 {Noun,Particle,Noun,Particle,Adj,Vb} # The walls of the room are white.
ドアを閉めます。 {Noun,Particle,Vb} # I close the door.
朝、顔を洗います。 {Noun,Noun,Particle,Vb} # In the morning, I wash my face.
花に水をあげます。 {Noun,Particle,Noun,Particle,Vb} # I water the flowers.
私は小さいアパートに住んでいます。 {Noun,Particle,Adj,Noun,Particle,Vb,Vb} # I live in a small apartment.
エアコンをつけます。 {Noun,Particle,Vb} # I turn on the air conditioner.
机の上を片付けます。 {Noun,Particle,Noun,Particle,Vb} # I tidy the top of my desk.
犬が庭で遊んでいます。 {Noun,Particle,Noun,Particle,Vb,Vb} # The dog is playing in the garden.
時計が壁にかかっています。 {Noun,Particle,Noun,Particle,Vb,Vb} # A clock is hanging on the wall.
夜は静かです。 {Noun,Particle,Adj,Vb} # It is quiet at night.
私はごみを出します。 {Noun,Particle,Noun,Particle,Vb} # I take out the garbage.
父は車を洗っています。 {Noun,Particle,Noun,Particle,Vb,Vb} # My father is washing the car.
新しいカーテンを買いました。 {Adj,Noun,Particle,Vb} # I bought new curtains.

# food
私はパンと卵を食べます。 {Noun,Particle,Noun,Particle,Noun,Particle,Vb} # I eat bread and eggs.
このラーメンはおいしいです。 {Det,Noun,Particle,Adj,Vb} # This ramen is delicious.
毎朝コーヒーを飲みます。 {Date,Noun,Particle,Vb} # I drink coffee every morning.
母の料理はとてもおいしいです。 {Noun,Particle,Noun,Particle,Adv,Adj,Vb} # My mother's cooking is very delicious.
野菜を切ります。 {Noun,Particle,Vb} # I cut the vegetables.
魚を焼きます。 {Noun,Particle,Vb} # I grill the fish.
このスープは熱いです。 {Det,Noun,Particle,Adj,Vb} # This soup is hot.
私は果物が好きです。 {Noun,Particle,Noun,Particle,Adj,Vb} # I like fruit.
昼ご飯は弁当です。 {Noun,Particle,Noun,Vb} # Lunch is a boxed lunch.
彼は肉をたくさん食べます。 {Noun,Particle,Noun,Particle,Adv,Vb} # He eats a lot of meat.
レストランで晩ご飯を食べます。 {Noun,Particle,Noun,Particle,Vb} # We eat dinner at a restaurant.
このケーキは甘いです。 {Det,Noun,Particle,Adj,Vb} # This cake is sweet.
冷たいお茶を飲みます。 {Adj,Noun,Particle,Vb} # I drink cold tea.
彼女は料理が上手です。 {Noun,Particle,Noun,Particle,Adj,Vb} # She is good at cooking.
私は辛い食べ物が好きです。 {Noun,Particle,Adj,Noun,Particle,Adj,Vb} # I like spicy food.
ご飯を炊きます。 {Noun,Particle,Vb} # I cook rice.
塩を少し入れます。 {Noun,Particle,Adv,Vb} # I add a little salt.
この店の寿司は有名です。 {Det,Noun,Particle,Noun,Particle,Adj,Vb} # This restaurant's sushi is famous.
友達とカレーを作りました。 {Noun,Particle,Noun,Particle,Vb} # I made curry with a friend.
朝は味噌汁を飲みます。 {Noun,Particle,Noun,Particle,Vb} # In the morning I have miso soup.
牛乳を買います。 {Noun,Particle,Vb} # I buy milk.
子供はアイスクリームが好きです。 {Noun,Particle,Noun,Particle,Adj,Vb} # Children like ice cream.
私は毎日野菜を食べます。 {Noun,Particle,Date,Noun,Particle,Vb} # I eat vegetables every day.
このみかんは酸っぱいです。 {Det,Noun,Particle,Adj,Vb} # This mandarin orange is sour.
箸で食べます。 {Noun,Particle,Vb} # I eat with chopsticks.
ビールを二本注文しました。 {Noun,Particle,Val,Noun,Vb} # I ordered two bottles of beer.
砂糖はどこですか。 {Noun,Particle,QuestionWord,Vb,Particle} # Where is the sugar?
私はお腹が空きました。 {Noun,Particle,Noun,Particle,Vb} # I am hungry.
喫茶店で紅茶を飲みました。 {Noun,Particle,Noun,Particle,Vb} # I drank black tea at a café.
父は魚が嫌いです。 {Noun,Particle,Noun,Particle,Adj,Vb} # My father dislikes fish.
このパンは柔らかいです。 {Det,Noun,Particle,Adj,Vb} # This bread is soft.
台所でにんじんを切っています。 {Noun,Particle,Noun,Particle,Vb,Vb} # I am chopping carrots in the kitchen.
晩ご飯は七時です。 {Noun,Particle,Val,Noun,Vb} # Dinner is at seven o'clock.
新鮮な野菜を買いました。 {Adj,Particle,Noun,Particle,Vb} # I bought fresh vegetables.

# work
私は会社で働いています。 {Noun,Particle,Noun,Particle,Vb,Vb} # I work at a company.
父は医者です。 {Noun,Particle,Noun,Vb} # My father is a doctor.
毎日電車で会社に行きます。 {Date,Noun,Particle,Noun,Particle,Vb} # I go to work by train every day.
会議は十時に始まります。 {Noun,Particle,Val,Noun,Particle,Vb} # The meeting starts at ten o'clock.
彼はメールを書いています。 {Noun,Particle,Noun,Particle,Vb,Vb} # He is writing an email.
仕事は五時に終わります。 {Noun,Particle,Val,Noun,Particle,Vb} # Work finishes at five o'clock.
部長は今日休みです。 {Noun,Particle,Date,Noun,Vb} # The department manager is off today.
私は銀行に勤めています。 {Noun,Particle,Noun,Particle,Vb,Vb} # I work for a bank.
彼女は看護師です。 {Noun,Particle,Noun,Vb} # She is a nurse.
今週はとても忙しいです。 {Date,Particle,Adv,Adj,Vb} # I am very busy this week.
書類を送ります。 {Noun,Particle,Vb} # I send the documents.
社長と話しました。 {Noun,Particle,Vb} # I talked with the company president.
パソコンが壊れました。 {Noun,Particle,Vb} # The computer broke.
田中さんは出張に行きました。 {Noun,Noun,Particle,Noun,Particle,Vb} # Mr. Tanaka went on a business trip.
新しい仕事を探しています。 {Adj,Noun,Particle,Vb,Vb} # I am looking for a new job.
私は工場で働きます。 {Noun,Particle,Noun,Particle,Vb} # I work at a factory.
電話をかけます。 {Noun,Particle,Vb} # I make a phone call.
お客さんが待っています。 {Noun,Particle,Vb,Vb} # A customer is waiting.
彼は毎日遅くまで働きます。 {Noun,Particle,Date,Adv,Particle,Vb} # He works until late every day.
給料は安いです。 {Noun,Particle,Adj,Vb} # The salary is low.
兄は警察官です。 {Noun,Particle,Noun,Vb} # My older brother is a police officer.
資料を準備します。 {Noun,Particle,Vb} # I prepare the materials.
月曜日に会議があります。 {Date,Particle,Noun,Particle,Vb} # There is a meeting on Monday.
彼女は英語を教えています。 {Noun,Particle,Noun,Particle,Vb,Vb} # She teaches English.
私は九時から五時まで働きます。 {Noun,Particle,Val,Noun,Particle,Val,Noun,Particle,Vb} # I work from nine to five.
事務所は三階にあります。 {Noun,Particle,Val,Noun,Particle,Vb} # The office is on the third floor.
同僚と昼ご飯を食べます。 {Noun,Particle,Noun,Particle,Vb} # I eat lunch with my colleagues.
姉は店で働いています。 {Noun,Particle,Noun,Particle,Vb,Vb} # My older sister works at a shop.
報告書を書きました。 {Noun,Particle,Vb} # I wrote a report.
先輩が手伝ってくれました。 {Noun,Particle,Vb,Vb} # A senior colleague helped me.
名刺を渡します。 {Noun,Particle,Vb} # I hand over my business card.

# school
私は学生です。 {Noun,Particle,Noun,Vb} # I am a student.
学校は八時半に始まります。 {Noun,Particle,Val,Noun,Noun,Particle,Vb} # School starts at eight thirty.
先生は黒板に字を書きます。 {Noun,Particle,Noun,Particle,Noun,Particle,Vb} # The teacher writes characters on the blackboard.
毎日日本語を勉強します。 {Date,Noun,Particle,Vb} # I study Japanese every day.
宿題がたくさんあります。 {Noun,Particle,Adv,Vb} # There is a lot of homework.
この問題は難しいです。 {Det,Noun,Particle,Adj,Vb} # This problem is difficult.
図書館で本を読みます。 {Noun,Particle,Noun,Particle,Vb} # I read books at the library.
彼は数学が得意です。 {Noun,Particle,Noun,Particle,Adj,Vb} # He is good at math.
試験は来週です。 {Noun,Particle,Date,Vb} # The exam is next week.
友達と学校に行きます。 {Noun,Particle,Noun,Particle,Vb} # I go to school with my friends.
教室は静かです。 {Noun,Particle,Adj,Vb} # The classroom is quiet.
漢字を覚えます。 {Noun,Particle,Vb} # I memorize kanji.
妹は小学生です。 {Noun,Particle,Noun,Vb} # My younger sister is an elementary school student.
ノートに名前を書きます。 {Noun,Particle,Noun,Particle,Vb} # I write my name in the notebook.
授業は面白いです。 {Noun,Particle,Adj,Vb} # The class is interesting.
私は大学で歴史を勉強しています。 {Noun,Particle,Noun,Particle,Noun,Particle,Vb,Vb} # I am studying history at university.
鉛筆を忘れました。 {Noun,Particle,Vb} # I forgot my pencil.
先生は優しいです。 {Noun,Particle,Adj,Vb} # The teacher is kind.
英語の辞書を使います。 {Noun,Particle,Noun,Particle,Vb} # I use an English dictionary.
昼休みに校庭で遊びます。 {Noun,Noun,Particle,Noun,Particle,Vb} # We play in the schoolyard at lunch break.
彼女は質問に答えました。 {Noun,Particle,Noun,Particle,Vb} # She answered the question.
テストは簡単でした。 {Noun,Particle,Adj,Vb} # The test was easy.
弟は中学校に通っています。 {Noun,Particle,Noun,Particle,Vb,Vb} # My younger brother attends junior high school.
作文を書きました。 {Noun,Particle,Vb} # I wrote an essay.
私は音楽の授業が好きです。 {Noun,Particle,Noun,Particle,Noun,Particle,Adj,Vb} # I like music class.
教科書を開きます。 {Noun,Particle,Vb} # I open the textbook.
夏休みは長いです。 {Noun,Noun,Particle,Adj,Vb} # Summer vacation is long.
毎晩単語を復習します。 {Date,Noun,Particle,Vb} # I review vocabulary every night.
新しい先生が来ました。 {Adj,Noun,Particle,Vb} # A new teacher came.
息子は絵を描いています。 {Noun,Particle,Noun,Particle,Vb,Vb} # My son is drawing a picture.

# travel
来月京都に行きます。 {Date,Noun,Particle,Vb} # I am going to Kyoto next month.
飛行機で沖縄へ行きました。 {Noun,Particle,Noun,Particle,Vb} # I went to Okinawa by plane.
ホテルを予約しました。 {Noun,Particle,Vb} # I booked a hotel.
電車が遅れています。 {Noun,Particle,Vb,Vb} # The train is delayed.
切符を買います。 {Noun,Particle,Vb} # I buy a ticket.
空港までタクシーで行きます。 {Noun,Particle,Noun,Particle,Vb} # I go to the airport by taxi.
私は旅行が好きです。 {Noun,Particle,Noun,Particle,Adj,Vb} # I like traveling.
荷物は重いです。 {Noun,Particle,Adj,Vb} # The luggage is heavy.
パスポートを見せます。 {Noun,Particle,Vb} # I show my passport.
新幹線は速いです。 {Noun,Particle,Adj,Vb} # The bullet train is fast.
駅で友達を待っています。 {Noun,Particle,Noun,Particle,Vb,Vb} # I am waiting for a friend at the station.
地図を見ます。 {Noun,Particle,Vb} # I look at the map.
海の近くに泊まりました。 {Noun,Particle,Noun,Particle,Vb} # We stayed near the sea.
彼は車を運転します。 {Noun,Particle,Noun,Particle,Vb} # He drives a car.
船で島へ渡ります。 {Noun,Particle,Noun,Particle,Vb} # We cross to the island by boat.
道が込んでいます。 {Noun,Particle,Vb,Vb} # The road is crowded.
自転車で学校に行きます。 {Noun,Particle,Noun,Particle,Vb} # I go to school by bicycle.
次の駅で降ります。 {Noun,Particle,Noun,Particle,Vb} # I get off at the next station.
写真をたくさん撮りました。 {Noun,Particle,Adv,Vb} # I took a lot of photos.
温泉に入りました。 {Noun,Particle,Vb} # I went in a hot spring.
観光客が多いです。 {Noun,Particle,Adj,Vb} # There are many tourists.
東京から大阪まで三時間かかります。 {Noun,Particle,Noun,Particle,Val,Noun,Vb} # It takes three hours from Tokyo to Osaka.
彼女は外国に住んでいます。 {Noun,Particle,Noun,Particle,Vb,Vb} # She lives abroad.
お土産を買いました。 {Noun,Particle,Vb} # I bought souvenirs.
橋を渡ります。 {Noun,Particle,Vb} # I cross the bridge.
地下鉄に乗ります。 {Noun,Particle,Vb} # I ride the subway.
旅館の部屋は広かったです。 {Noun,Particle,Noun,Particle,Adj,Vb} # The room at the inn was spacious.
山に登りました。 {Noun,Particle,Vb} # I climbed a mountain.
飛行機は午後二時に着きます。 {Noun,Particle,Date,Val,Noun,Particle,Vb} # The plane arrives at two in the afternoon.

# weather and nature
今日は天気がいいです。 {Date,Particle,Noun,Particle,Adj,Vb} # The weather is nice today.
雨が降っています。 {Noun,Particle,Vb,Vb} # It is raining.
明日は雪が降ります。 {Date,Particle,Noun,Particle,Vb} # It will snow tomorrow.
今日は暑いです。 {Date,Particle,Adj,Vb} # It is hot today.
風が強いです。 {Noun,Particle,Adj,Vb} # The wind is strong.
空は青いです。 {Noun,Particle,Adj,Vb} # The sky is blue.
冬は寒いです。 {Noun,Particle,Adj,Vb} # Winter is cold.
春に桜が咲きます。 {Noun,Particle,Noun,Particle,Vb} # Cherry blossoms bloom in spring.
夏は暑いです。 {Noun,Particle,Adj,Vb} # Summer is hot.
秋は涼しいです。 {Noun,Particle,Adj,Vb} # Autumn is cool.
月がきれいです。 {Noun,Particle,Adj,Vb} # The moon is beautiful.
星が光っています。 {Noun,Particle,Vb,Vb} # The stars are shining.
川の水は冷たいです。 {Noun,Particle,Noun,Particle,Adj,Vb} # The river water is cold.
鳥が飛んでいます。 {Noun,Particle,Vb,Vb} # The birds are flying.
今日は曇りです。 {Date,Particle,Noun,Vb} # It is cloudy today.
台風が来ます。 {Noun,Particle,Vb} # A typhoon is coming.
山の空気はおいしいです。 {Noun,Particle,Noun,Particle,Adj,Vb} # The mountain air is fresh.
太陽が昇ります。 {Noun,Particle,Vb} # The sun rises.
葉が赤くなりました。 {Noun,Particle,Adv,Vb} # The leaves turned red.
海は静かです。 {Noun,Particle,Adj,Vb} # The sea is calm.
森の中は暗いです。 {Noun,Particle,Noun,Particle,Adj,Vb} # It is dark in the forest.
池に魚がいます。 {Noun,Particle,Noun,Particle,Vb} # There are fish in the pond.
朝は霧が出ます。 {Noun,Particle,Noun,Particle,Vb} # Fog appears in the morning.
夕方、空が赤くなります。 {Noun,Noun,Particle,Adv,Vb} # In the evening, the sky turns red.
今年の冬は暖かいです。 {Date,Particle,Noun,Particle,Adj,Vb} # This winter is warm.

# health and the body
頭が痛いです。 {Noun,Particle,Adj,Vb} # I have a headache.
熱があります。 {Noun,Particle,Vb} # I have a fever.
病院に行きます。 {Noun,Particle,Vb} # I go to the hospital.
薬を飲みます。 {Noun,Particle,Vb} # I take medicine.
風邪を引きました。 {Noun,Particle,Vb} # I caught a cold.
医者は親切です。 {Noun,Particle,Adj,Vb} # The doctor is kind.
お腹が痛いです。 {Noun,Particle,Adj,Vb} # My stomach hurts.
毎日運動します。 {Date,Vb} # I exercise every day.
祖父は元気です。 {Noun,Particle,Adj,Vb} # My grandfather is healthy.
手を洗います。 {Noun,Particle,Vb} # I wash my hands.
彼は足が長いです。 {Noun,Particle,Noun,Particle,Adj,Vb} # He has long legs.
目が疲れました。 {Noun,Particle,Vb} # My eyes are tired.
歯医者に行きました。 {Noun,Particle,Vb} # I went to the dentist.
私はよく寝ます。 {Noun,Particle,Adv,Vb} # I sleep well.
彼女は髪が短いです。 {Noun,Particle,Noun,Particle,Adj,Vb} # She has short hair.
咳が出ます。 {Noun,Particle,Vb} # I have a cough.
少し休みます。 {Adv,Vb} # I rest a little.
のどが渇きました。 {Noun,Particle,Vb} # I am thirsty.
体の調子が悪いです。 {Noun,Particle,Noun,Particle,Adj,Vb} # I am not feeling well.
彼は背が高いです。 {Noun,Particle,Noun,Particle,Adj,Vb} # He is tall.
毎朝公園を走ります。 {Date,Noun,Particle,Vb} # I run in the park every morning.
指を切りました。 {Noun,Particle,Vb} # I cut my finger.
眼鏡をかけます。 {Noun,Particle,Vb} # I put on my glasses.
祖母は耳が遠いです。 {Noun,Particle,Noun,Particle,Adj,Vb} # My grandmother is hard of hearing.
今日は早く寝ます。 {Date,Particle,Adv,Vb} # I will go to bed early today.
薬局で薬を買いました。 {Noun,Particle,Noun,Particle,Vb} # I bought medicine at the pharmacy.

# shopping and money
スーパーで買い物をします。 {Noun,Particle,Noun,Particle,Vb} # I shop at the supermarket.
この靴は高いです。 {Det,Noun,Particle,Adj,Vb} # These shoes are expensive.
このかばんは安いです。 {Det,Noun,Particle,Adj,Vb} # This bag is cheap.
新しい服を買いました。 {Adj,Noun,Particle,Vb} # I bought new clothes.
これは千円です。 {Noun,Particle,Val,Noun,Vb} # This is one thousand yen.
店は十時に開きます。 {Noun,Particle,Val,Noun,Particle,Vb} # The shop opens at ten o'clock.
カードで払います。 {Noun,Particle,Vb} # I pay by card.
このシャツは小さいです。 {Det,Noun,Particle,Adj,Vb} # This shirt is small.
財布を忘れました。 {Noun,Particle,Vb} # I forgot my wallet.
お金がありません。 {Noun,Particle,Vb} # I have no money.
デパートで時計を買いました。 {Noun,Particle,Noun,Particle,Vb} # I bought a watch at the department store.
赤い傘を買います。 {Adj,Noun,Particle,Vb} # I buy a red umbrella.
店員は親切でした。 {Noun,Particle,Adj,Vb} # The shop clerk was kind.
本屋で雑誌を買いました。 {Noun,Particle,Noun,Particle,Vb} # I bought a magazine at the bookstore.
この帽子はかわいいです。 {Det,Noun,Particle,Adj,Vb} # This hat is cute.
野菜は安かったです。 {Noun,Particle,Adj,Vb} # The vegetables were cheap.
レシートをもらいました。 {Noun,Particle,Vb} # I got a receipt.
コンビニでおにぎりを買います。 {Noun,Particle,Noun,Particle,Vb} # I buy rice balls at the convenience store.
黒い靴が欲しいです。 {Adj,Noun,Particle,Adj,Vb} # I want black shoes.
彼女は花を買いました。 {Noun,Particle,Noun,Particle,Vb} # She bought flowers.
この店は日曜日は休みです。 {Det,Noun,Particle,Date,Particle,Noun,Vb} # This shop is closed on Sundays.
切手を五枚買いました。 {Noun,Particle,Val,Noun,Vb} # I bought five stamps.
銀行でお金を借ります。 {Noun,Particle,Noun,Particle,Vb} # I borrow money at the bank.
このカメラは軽いです。 {Det,Noun,Particle,Adj,Vb} # This camera is light.
市場で魚を買います。 {Noun,Particle,Noun,Particle,Vb} # I buy fish at the market.
袋は要りますか。 {Noun,Particle,Vb,Particle} # Do you need a bag?
母にプレゼントを買いました。 {Noun,Particle,Noun,Particle,Vb} # I bought a present for my mother.
このセーターは暖かいです。 {Det,Noun,Particle,Adj,Vb} # This sweater is warm.
レジでお金を払います。 {Noun,Particle,Noun,Particle,Vb} # I pay at the cash register.
値段が上がりました。 {Noun,Particle,Vb} # The price went up.

# family and people
私の家族は四人です。 {Noun,Particle,Noun,Particle,Val,Noun,Vb} # There are four people in my family.
姉は東京に住んでいます。 {Noun,Particle,Noun,Particle,Vb,Vb} # My older sister lives in Tokyo.
弟は高校生です。 {Noun,Particle,Noun,Vb} # My younger brother is a high school student.
祖父は八十歳です。 {Noun,Particle,Val,Noun,Vb} # My grandfather is eighty years old.
母は優しいです。 {Noun,Particle,Adj,Vb} # My mother is kind.
父は背が高いです。 {Noun,Particle,Noun,Particle,Adj,Vb} # My father is tall.
彼女は私の友達です。 {Noun,Particle,Noun,Particle,Noun,Vb} # She is my friend.
赤ちゃんが泣いています。 {Noun,Particle,Vb,Vb} # The baby is crying.
妻は先生です。 {Noun,Particle,Noun,Vb} # My wife is a teacher.
夫は料理が好きです。 {Noun,Particle,Noun,Particle,Adj,Vb} # My husband likes cooking.
娘は五歳です。 {Noun,Particle,Val,Noun,Vb} # My daughter is five years old.
叔父は大阪に住んでいます。 {Noun,Particle,Noun,Particle,Vb,Vb} # My uncle lives in Osaka.
祖母は毎朝散歩します。 {Noun,Particle,Date,Vb} # My grandmother takes a walk every morning.
山田さんは私の隣に住んでいます。 {Noun,Noun,Particle,Noun,Particle,Noun,Particle,Vb,Vb} # Mr. Yamada lives next door to me.
彼は私の兄です。 {Noun,Particle,Noun,Particle,Noun,Vb} # He is my older brother.
両親は元気です。 {Noun,Particle,Adj,Vb} # My parents are well.
鈴木さんは親切な人です。 {Noun,Noun,Particle,Adj,Particle,Noun,Vb} # Ms. Suzuki is a kind person.
妹はピアノを弾きます。 {Noun,Particle,Noun,Particle,Vb} # My younger sister plays the piano.
友達が家に来ました。 {Noun,Particle,Noun,Particle,Vb} # A friend came to my house.
息子は野球が好きです。 {Noun,Particle,Noun,Particle,Adj,Vb} # My son likes baseball.
彼女は明るい人です。 {Noun,Particle,Adj,Noun,Vb} # She is a cheerful person.
私は毎週母に電話します。 {Noun,Particle,Date,Noun,Particle,Vb} # I phone my mother every week.
姉は去年結婚しました。 {Noun,Particle,Date,Vb} # My older sister got married last year.
佐藤さんは若いです。 {Noun,Noun,Particle,Adj,Vb} # Mr. Sato is young.
兄はアメリカにいます。 {Noun,Particle,Noun,Particle,Vb} # My older brother is in America.
家族と晩ご飯を食べます。 {Noun,Particle,Noun,Particle,Vb} # I eat dinner with my family.
祖父は庭にいます。 {Noun,Particle,Noun,Particle,Vb} # My grandfather is in the garden.
彼の妻は歌手です。 {Noun,Particle,Noun,Particle,Noun,Vb} # His wife is a singer.
私は犬を飼っています。 {Noun,Particle,Noun,Particle,Vb,Vb} # I have a dog.

# around town
郵便局は銀行の隣です。 {Noun,Particle,Noun,Particle,Noun,Vb} # The post office is next to the bank.
公園に人がたくさんいます。 {Noun,Particle,Noun,Particle,Adv,Vb} # There are many people in the park.
この町は静かです。 {Det,Noun,Particle,Adj,Vb} # This town is quiet.
駅の隣に本屋があります。 {Noun,Particle,Noun,Particle,Noun,Particle,Vb} # There is a bookstore next to the station.
道を渡ります。 {Noun,Particle,Vb} # I cross the road.
図書館は九時に開きます。 {Noun,Particle,Val,Noun,Particle,Vb} # The library opens at nine o'clock.
交番はあそこです。 {Noun,Particle,Noun,Vb} # The police box is over there.
この通りはにぎやかです。 {Det,Noun,Particle,Adj,Vb} # This street is lively.
映画館は駅の近くにあります。 {Noun,Particle,Noun,Particle,Noun,Particle,Vb} # The movie theater is near the station.
東京は大きい町です。 {Noun,Particle,Adj,Noun,Vb} # Tokyo is a big city.
信号が赤です。 {Noun,Particle,Noun,Vb} # The traffic light is red.
病院の前でバスを降ります。 {Noun,Particle,Noun,Particle,Noun,Particle,Vb} # I get off the bus in front of the hospital.
新しい店ができました。 {Adj,Noun,Particle,Vb} # A new shop has opened.
市役所はどこですか。 {Noun,Particle,QuestionWord,Vb,Particle} # Where is the city hall?
角を右に曲がります。 {Noun,Particle,Noun,Particle,Vb} # I turn right at the corner.
この建物は古いです。 {Det,Noun,Particle,Adj,Vb} # This building is old.
近くにコンビニがあります。 {Noun,Particle,Noun,Particle,Vb} # There is a convenience store nearby.
駐車場は広いです。 {Noun,Particle,Adj,Vb} # The parking lot is large.
神社で祭りがあります。 {Noun,Particle,Noun,Particle,Vb} # There is a festival at the shrine.
喫茶店で友達に会いました。 {Noun,Particle,Noun,Particle,Vb} # I met a friend at a café.
この道は狭いです。 {Det,Noun,Particle,Adj,Vb} # This road is narrow.
美術館は月曜日は休みです。 {Noun,Particle,Date,Particle,Noun,Vb} # The art museum is closed on Mondays.
学校の隣に公園があります。 {Noun,Particle,Noun,Particle,Noun,Particle,Vb} # There is a park next to the school.
パン屋は朝七時に開きます。 {Noun,Particle,Noun,Val,Noun,Particle,Vb} # The bakery opens at seven in the morning.
大阪は食べ物がおいしいです。 {Noun,Particle,Noun,Particle,Adj,Vb} # The food in Osaka is delicious.
橋の上から川を見ます。 {Noun,Particle,Noun,Particle,Noun,Particle,Vb} # I look at the river from the bridge.
その店は有名です。 {Det,Noun,Particle,Adj,Vb} # That shop is famous.
町の真ん中に城があります。 {Noun,Particle,Noun,Particle,Noun,Particle,Vb} # There is a castle in the middle of the town.
夜の町はきれいです。 {Noun,Particle,Noun,Particle,Adj,Vb} # The town is beautiful at night.
私は田舎に住んでいます。 {Noun,Particle,Noun,Particle,Vb,Vb} # I live in the countryside.

# leisure
週末に映画を見ます。 {Date,Particle,Noun,Particle,Vb} # I watch movies on the weekend.
私は音楽を聞きます。 {Noun,Particle,Noun,Particle,Vb} # I listen to music.
彼はギターを弾きます。 {Noun,Particle,Noun,Particle,Vb} # He plays the guitar.
友達とテニスをします。 {Noun,Particle,Noun,Particle,Vb} # I play tennis with my friends.
日曜日に公園で散歩します。 {Date,Particle,Noun,Particle,Vb} # I take a walk in the park on Sunday.
私の趣味は料理です。 {Noun,Particle,Noun,Particle,Noun,Vb} # My hobby is cooking.
彼女は絵を描きます。 {Noun,Particle,Noun,Particle,Vb} # She paints pictures.
毎晩本を読みます。 {Date,Noun,Particle,Vb} # I read a book every night.
海で泳ぎます。 {Noun,Particle,Vb} # I swim in the sea.
子供はゲームをしています。 {Noun,Particle,Noun,Particle,Vb,Vb} # The child is playing a game.
私はサッカーを見ます。 {Noun,Particle,Noun,Particle,Vb} # I watch soccer.
彼は歌が上手です。 {Noun,Particle,Noun,Particle,Adj,Vb} # He is good at singing.
写真を撮ります。 {Noun,Particle,Vb} # I take photos.
友達とカラオケに行きました。 {Noun,Particle,Noun,Particle,Vb} # I went to karaoke with friends.
この映画は面白いです。 {Det,Noun,Particle,Adj,Vb} # This movie is interesting.
私は釣りが好きです。 {Noun,Particle,Noun,Particle,Adj,Vb} # I like fishing.
彼女は毎日ヨガをします。 {Noun,Particle,Date,Noun,Particle,Vb} # She does yoga every day.
川で魚を釣ります。 {Noun,Particle,Noun,Particle,Vb} # I catch fish in the river.
週末は家でゆっくり休みます。 {Date,Particle,Noun,Particle,Adv,Vb} # On the weekend I rest quietly at home.
弟は漫画を読んでいます。 {Noun,Particle,Noun,Particle,Vb,Vb} # My younger brother is reading a comic.
私はダンスを習っています。 {Noun,Particle,Noun,Particle,Vb,Vb} # I am learning to dance.
父はゴルフをします。 {Noun,Particle,Noun,Particle,Vb} # My father plays golf.
冬はスキーをします。 {Noun,Particle,Noun,Particle,Vb} # In winter I ski.
コンサートに行きました。 {Noun,Particle,Vb} # I went to a concert.
彼は毎朝走ります。 {Noun,Particle,Date,Vb} # He runs every morning.
テレビで野球を見ます。 {Noun,Particle,Noun,Particle,Vb} # I watch baseball on television.
私は花を育てています。 {Noun,Particle,Noun,Particle,Vb,Vb} # I am growing flowers.
友達と山に登ります。 {Noun,Particle,Noun,Particle,Vb} # I climb mountains with my friends.
彼女は歌を歌います。 {Noun,Particle,Noun,Particle,Vb} # She sings songs.
休みの日は遅く起きます。 {Noun,Particle,Noun,Particle,Adv,Vb} # On my days off I get up late.

# descriptions
この本は面白いです。 {Det,Noun,Particle,Adj,Vb} # This book is interesting.
その犬は小さいです。 {Det,Noun,Particle,Adj,Vb} # That dog is small.
あの山は高いです。 {Det,Noun,Particle,Adj,Vb} # That mountain over there is high.
彼は親切です。 {Noun,Particle,Adj,Vb} # He is kind.
彼女はきれいです。 {Noun,Particle,Adj,Vb} # She is beautiful.
この部屋は明るいです。 {Det,Noun,Particle,Adj,Vb} # This room is bright.
私の車は白いです。 {Noun,Particle,Noun,Particle,Adj,Vb} # My car is white.
この川は長いです。 {Det,Noun,Particle,Adj,Vb} # This river is long.
日本語は難しいです。 {Noun,Particle,Adj,Vb} # Japanese is difficult.
この荷物は軽いです。 {Det,Noun,Particle,Adj,Vb} # This package is light.
彼は有名な歌手です。 {Noun,Particle,Adj,Particle,Noun,Vb} # He is a famous singer.
これは大切な写真です。 {Noun,Particle,Adj,Particle,Noun,Vb} # This is an important photo.
この道は危ないです。 {Det,Noun,Particle,Adj,Vb} # This road is dangerous.
彼女の声はきれいです。 {Noun,Particle,Noun,Particle,Adj,Vb} # Her voice is beautiful.
この映画はつまらないです。 {Det,Noun,Particle,Adj,Vb} # This movie is boring.
その話は本当です。 {Det,Noun,Particle,Noun,Vb} # That story is true.
私は嬉しいです。 {Noun,Particle,Adj,Vb} # I am happy.
彼は悲しい顔をしています。 {Noun,Particle,Adj,Noun,Particle,Vb,Vb} # He has a sad look on his face.
この町は便利です。 {Det,Noun,Particle,Adj,Vb} # This town is convenient.
この椅子は丈夫です。 {Det,Noun,Particle,Adj,Vb} # This chair is sturdy.
彼女は静かな人です。 {Noun,Particle,Adj,Particle,Noun,Vb} # She is a quiet person.
この問題は簡単です。 {Det,Noun,Particle,Adj,Vb} # This problem is easy.
夜の道は暗いです。 {Noun,Particle,Noun,Particle,Adj,Vb} # The road at night is dark.
この箱は重いです。 {Det,Noun,Particle,Adj,Vb} # This box is heavy.
彼は強いです。 {Noun,Particle,Adj,Vb} # He is strong.
このお茶は苦いです。 {Det,Noun,Particle,Adj,Vb} # This tea is bitter.
私は眠いです。 {Noun,Particle,Adj,Vb} # I am sleepy.
その猫は黒いです。 {Det,Noun,Particle,Adj,Vb} # That cat is black.
この公園は広いです。 {Det,Noun,Particle,Adj,Vb} # This park is spacious.
彼女は忙しい人です。 {Noun,Particle,Adj,Noun,Vb} # She is a busy person.
この時計は正確です。 {Det,Noun,Particle,Adj,Vb} # This clock is accurate.
あの建物は新しいです。 {Det,Noun,Particle,Adj,Vb} # That building over there is new.
この歌は古いです。 {Det,Noun,Particle,Adj,Vb} # This song is old.
彼は真面目な学生です。 {Noun,Particle,Adj,Particle,Noun,Vb} # He is a serious student.
今日の空は暗いです。 {Date,Particle,Noun,Particle,Adj,Vb} # Today's sky is dark.

# past
昨日、映画を見ました。 {Date,Noun,Particle,Vb} # Yesterday, I watched a movie.
先週、友達に会いました。 {Date,Noun,Particle,Vb} # Last week, I met a friend.
昨日は忙しかったです。 {Date,Particle,Adj,Vb} # Yesterday was busy.
朝ご飯を食べました。 {Noun,Particle,Vb} # I ate breakfast.
彼は手紙を書きました。 {Noun,Particle,Noun,Particle,Vb} # He wrote a letter.
私は駅まで歩きました。 {Noun,Particle,Noun,Particle,Vb} # I walked to the station.
去年、日本に来ました。 {Date,Noun,Particle,Vb} # I came to Japan last year.
昨日の夜、雨が降りました。 {Date,Particle,Noun,Noun,Particle,Vb} # It rained last night.
彼女は早く帰りました。 {Noun,Particle,Adv,Vb} # She went home early.
試験は難しかったです。 {Noun,Particle,Adj,Vb} # The exam was difficult.
私は窓を閉めました。 {Noun,Particle,Noun,Particle,Vb} # I closed the window.
先月、新しい車を買いました。 {Date,Adj,Noun,Particle,Vb} # Last month, I bought a new car.
子供の時、北海道に住んでいました。 {Noun,Particle,Noun,Noun,Particle,Vb,Vb} # When I was a child, I lived in Hokkaido.
昨日は休みでした。 {Date,Particle,Noun,Vb} # Yesterday was a day off.
彼は鍵を落としました。 {Noun,Particle,Noun,Particle,Vb} # He dropped his key.
私は友達に本を貸しました。 {Noun,Particle,Noun,Particle,Noun,Particle,Vb} # I lent a book to a friend.
旅行は楽しかったです。 {Noun,Particle,Adj,Vb} # The trip was fun.
電車は込んでいました。 {Noun,Particle,Vb,Vb} # The train was crowded.
彼女は部屋を出ました。 {Noun,Particle,Noun,Particle,Vb} # She left the room.
私は昨日十時間寝ました。 {Noun,Particle,Date,Val,Noun,Vb} # I slept for ten hours yesterday.
先生は学生を褒めました。 {Noun,Particle,Noun,Particle,Vb} # The teacher praised the student.
今朝、パンを食べました。 {Date,Noun,Particle,Vb} # This morning, I ate bread.
父は昨日釣りに行きました。 {Noun,Particle,Date,Noun,Particle,Vb} # My father went fishing yesterday.
私は手を上げました。 {Noun,Particle,Noun,Particle,Vb} # I raised my hand.
彼は大学を卒業しました。 {Noun,Particle,Noun,Particle,Vb} # He graduated from university.
昨日、傘を忘れました。 {Date,Noun,Particle,Vb} # Yesterday, I forgot my umbrella.
映画は二時間でした。 {Noun,Particle,Val,Noun,Vb} # The movie was two hours long.
部屋は寒かったです。 {Noun,Particle,Adj,Vb} # The room was cold.
彼女は東京で生まれました。 {Noun,Particle,Noun,Particle,Vb} # She was born in Tokyo.
先週は暇でした。 {Date,Particle,Adj,Vb} # I was free last week.

# future and intentions
明日、学校に行きます。 {Date,Noun,Particle,Vb} # Tomorrow, I will go to school.
来週、試験があります。 {Date,Noun,Particle,Vb} # Next week, there is an exam.
来年、日本へ行きたいです。 {Date,Noun,Particle,Vb,Vb} # Next year, I want to go to Japan.
私は医者になりたいです。 {Noun,Particle,Noun,Particle,Vb,Vb} # I want to become a doctor.
明日は晴れるでしょう。 {Date,Particle,Vb,Vb} # It will probably be sunny tomorrow.
週末に友達と会います。 {Date,Particle,Noun,Particle,Vb} # I will meet a friend on the weekend.
新しい靴を買いたいです。 {Adj,Noun,Particle,Vb,Vb} # I want to buy new shoes.
来月、引っ越します。 {Date,Vb} # Next month, I will move.
今晩、映画を見ましょう。 {Date,Noun,Particle,Vb} # Let's watch a movie tonight.
私は水が飲みたいです。 {Noun,Particle,Noun,Particle,Vb,Vb} # I want to drink water.
明日は早く起きます。 {Date,Particle,Adv,Vb} # I will get up early tomorrow.
夏休みに海へ行きます。 {Noun,Noun,Particle,Noun,Particle,Vb} # I will go to the sea during summer vacation.
彼は来年結婚します。 {Noun,Particle,Date,Vb} # He will get married next year.
一緒に昼ご飯を食べましょう。 {Noun,Particle,Noun,Particle,Vb} # Let's eat lunch together.
私は日本語を勉強したいです。 {Noun,Particle,Noun,Particle,Vb,Vb} # I want to study Japanese.
来週の金曜日に帰ります。 {Date,Particle,Date,Particle,Vb} # I will return next Friday.
少し休みましょう。 {Adv,Vb} # Let's rest a little.
明日、母に電話します。 {Date,Noun,Particle,Vb} # Tomorrow, I will phone my mother.
私は先生になるつもりです。 {Noun,Particle,Noun,Particle,Vb,Noun,Vb} # I intend to become a teacher.
今日は家にいます。 {Date,Particle,Noun,Particle,Vb} # I will stay home today.
彼女は来月日本に来ます。 {Noun,Particle,Date,Noun,Particle,Vb} # She will come to Japan next month.
明日は雨でしょう。 {Date,Particle,Noun,Vb} # It will probably rain tomorrow.
私は新しいパソコンが欲しいです。 {Noun,Particle,Adj,Noun,Particle,Adj,Vb} # I want a new computer.
午後、買い物に行きます。 {Date,Noun,Particle,Vb} # In the afternoon, I will go shopping.
公園で会いましょう。 {Noun,Particle,Vb} # Let's meet at the park.
将来、外国で働きたいです。 {Noun,Noun,Particle,Vb,Vb} # In the future, I want to work abroad.

# negation
私は肉を食べません。 {Noun,Particle,Noun,Particle,Vb|Negative} # I do not eat meat.
彼は学生ではありません。 {Noun,Particle,Noun,Vb|Negative} # He is not a student.
今日は寒くないです。 {Date,Particle,Adj|Negative,Vb} # It is not cold today.
私はお酒を飲みません。 {Noun,Particle,Noun,Particle,Vb|Negative} # I do not drink alcohol.
昨日は学校に行きませんでした。 {Date,Particle,Noun,Particle,Vb|Negative} # I did not go to school yesterday.
この本は面白くないです。 {Det,Noun,Particle,Adj|Negative,Vb} # This book is not interesting.
彼女はまだ来ません。 {Noun,Particle,Adv,Vb|Negative} # She has not come yet.
時間がありません。 {Noun,Particle,Vb|Negative} # I have no time.
私はテレビを見ません。 {Noun,Particle,Noun,Particle,Vb|Negative} # I do not watch television.
この部屋は静かではありません。 {Det,Noun,Particle,Adj,Vb|Negative} # This room is not quiet.
彼は何も言いませんでした。 {Noun,Particle,QuestionWord,Particle,Vb|Negative} # He did not say anything.
私は車を持っていません。 {Noun,Particle,Noun,Particle,Vb,Vb|Negative} # I do not have a car.
今日は忙しくないです。 {Date,Particle,Adj|Negative,Vb} # I am not busy today.
誰もいません。 {QuestionWord,Particle,Vb|Negative} # Nobody is here.
私は泳げません。 {Noun,Particle,Vb|Negative} # I cannot swim.
この水は冷たくないです。 {Det,Noun,Particle,Adj|Negative,Vb} # This water is not cold.
彼女は魚を食べない。 {Noun,Particle,Noun,Particle,Vb|Negative} # She does not eat fish.
宿題が終わりません。 {Noun,Particle,Vb|Negative} # The homework is not finished.
私は分かりません。 {Noun,Particle,Vb|Negative} # I do not understand.
明日は会社に行きません。 {Date,Particle,Noun,Particle,Vb|Negative} # I will not go to work tomorrow.
その店は遠くないです。 {Det,Noun,Particle,Adj|Negative,Vb} # That shop is not far.
彼は日本人ではありません。 {Noun,Particle,Noun,Vb|Negative} # He is not Japanese.
私は朝ご飯を食べませんでした。 {Noun,Particle,Noun,Particle,Vb|Negative} # I did not eat breakfast.
お金が足りません。 {Noun,Particle,Vb|Negative} # There is not enough money.
私はあまり本を読みません。 {Noun,Particle,Adv,Noun,Particle,Vb|Negative} # I do not read books much.
今日は雨が降りません。 {Date,Particle,Noun,Particle,Vb|Negative} # It will not rain today.

# questions
これは何ですか。 {Noun,Particle,QuestionWord,Vb,Particle} # What is this?
あなたの名前は何ですか。 {Noun,Particle,Noun,Particle,QuestionWord,Vb,Particle} # What is your name?
トイレはどこですか。 {Noun,Particle,QuestionWord,Vb,Particle} # Where is the toilet?
誕生日はいつですか。 {Noun,Particle,QuestionWord,Vb,Particle} # When is your birthday?
これはいくらですか。 {Noun,Particle,QuestionWord,Vb,Particle} # How much is this?
あの女の人は誰ですか。 {Det,Noun,Particle,Noun,Particle,QuestionWord,Vb,Particle} # Who is that woman?
どうして泣いていますか。 {QuestionWord,Vb,Vb,Particle} # Why are you crying?
何を食べますか。 {QuestionWord,Particle,Vb,Particle} # What will you eat?
どこに住んでいますか。 {QuestionWord,Particle,Vb,Vb,Particle} # Where do you live?
いつ日本に来ましたか。 {QuestionWord,Noun,Particle,Vb,Particle} # When did you come to Japan?
誰が来ましたか。 {QuestionWord,Particle,Vb,Particle} # Who came?
授業は何時からですか。 {Noun,Particle,QuestionWord,Noun,Particle,Vb,Particle} # What time does the class start?
どんな映画が好きですか。 {QuestionWord,Noun,Particle,Adj,Vb,Particle} # What kind of movies do you like?
学校はどうですか。 {Noun,Particle,QuestionWord,Vb,Particle} # How is school?
この電車は東京に行きますか。 {Det,Noun,Particle,Noun,Particle,Vb,Particle} # Does this train go to Tokyo?
日本語が分かりますか。 {Noun,Particle,Vb,Particle} # Do you understand Japanese?
コーヒーを飲みますか。 {Noun,Particle,Vb,Particle} # Will you drink coffee?
元気ですか。 {Adj,Vb,Particle} # Are you well?
駅は遠いですか。 {Noun,Particle,Adj,Vb,Particle} # Is the station far?
昨日何をしましたか。 {Date,QuestionWord,Particle,Vb,Particle} # What did you do yesterday?
兄弟がいますか。 {Noun,Particle,Vb,Particle} # Do you have siblings?
なぜ遅れましたか。 {QuestionWord,Vb,Particle} # Why were you late?
どれがあなたの傘ですか。 {QuestionWord,Particle,Noun,Particle,Noun,Vb,Particle} # Which one is your umbrella?
明日は暇ですか。 {Date,Particle,Adj,Vb,Particle} # Are you free tomorrow?
誰と行きますか。 {QuestionWord,Particle,Vb,Particle} # Who are you going with?
この席は空いていますか。 {Det,Noun,Particle,Vb,Vb,Particle} # Is this seat free?
何人来ますか。 {QuestionWord,Noun,Vb,Particle} # How many people are coming?
仕事は何時に終わりますか。 {Noun,Particle,QuestionWord,Noun,Particle,Vb,Particle} # What time does work finish?
どこで昼ご飯を食べますか。 {QuestionWord,Particle,Noun,Particle,Vb,Particle} # Where do you eat lunch?
犬は好きですか。 {Noun,Particle,Adj,Vb,Particle} # Do you like dogs?

# requests and set phrases
窓を閉めてください。 {Noun,Particle,Vb,Vb} # Please close the window.
ここに座ってください。 {Noun,Particle,Vb,Vb} # Please sit here.
少し待ってください。 {Adv,Vb,Vb} # Please wait a moment.
名前を書いてください。 {Noun,Particle,Vb,Vb} # Please write your name.
ゆっくり話してください。 {Adv,Vb,Vb} # Please speak slowly.
水をください。 {Noun,Particle,Vb} # Water, please.
この本を読んでください。 {Det,Noun,Particle,Vb,Vb} # Please read this book.
道を教えてください。 {Noun,Particle,Vb,Vb} # Please tell me the way.
静かにしてください。 {Adv,Vb,Vb} # Please be quiet.
写真を撮ってください。 {Noun,Particle,Vb,Vb} # Please take a photo.
手を洗ってください。 {Noun,Particle,Vb,Vb} # Please wash your hands.
明日、電話してください。 {Date,Vb,Vb} # Please call me tomorrow.
電気をつけてください。 {Noun,Particle,Vb,Vb} # Please turn on the light.
こちらに来てください。 {Noun,Particle,Vb,Vb} # Please come this way.
早く起きてください。 {Adv,Vb,Vb} # Please get up early.
薬を飲んでください。 {Noun,Particle,Vb,Vb} # Please take the medicine.
ドアを開けてください。 {Noun,Particle,Vb,Vb} # Please open the door.
ここで靴を脱いでください。 {Noun,Particle,Noun,Particle,Vb,Vb} # Please take off your shoes here.
気をつけてください。 {Noun,Particle,Vb,Vb} # Please be careful.
はい、分かりました。 {Expr,Vb} # Yes, I understand.
ありがとう。 {Expr} # Thank you.
こんにちは。 {Expr} # Hello.
すみません、駅はどこですか。 {Expr,Noun,Particle,QuestionWord,Vb,Particle} # Excuse me, where is the station?
いいえ、違います。 {Expr,Vb} # No, that is wrong.

# ===== currently mis-segmented =====

# a verb split from its ending
宿題をやります。 {Noun,Particle,Vb} # I do my homework.  (やり|ます)
銀行でお金をおろします。 {Noun,Particle,Noun,Particle,Vb} # I withdraw money at the bank.  (おろ|します)
財布をなくしました。 {Noun,Particle,Vb} # I lost my wallet.  (なく|しました)
書類をコピーします。 {Noun,Particle,Vb} # I copy the documents.  (コピー|します)

# a て-form fused with its helper verb
電話が鳴っています。 {Noun,Particle,Vb,Vb} # The phone is ringing.  (鳴っています as one term)
鳥が鳴いています。 {Noun,Particle,Vb,Vb} # A bird is singing.  (鳴いています as one term)

# a word split in half
父は毎日残業します。 {Noun,Particle,Date,Vb} # My father works overtime every day.  (毎日残|業します)
今日は蒸し暑いです。 {Date,Particle,Adj,Vb} # It is muggy today.  (蒸|し|暑い)
玉ねぎを切ります。 {Noun,Particle,Vb} # I chop the onion.  (玉|ねぎ)

# a prefix split off
私は犬が大好きです。 {Noun,Particle,Noun,Particle,Adj,Vb} # I love dogs.  (大|好き)
店員がお釣りを渡します。 {Noun,Particle,Noun,Particle,Vb} # The clerk hands over the change.  (お|釣り)
お元気ですか。 {Adj,Vb,Particle} # How are you?  (お|元気)

# さん split inside a word - these are single words, not a name + さん
奥さんは先生です。 {Noun,Particle,Noun,Vb} # His wife is a teacher.  (奥|さん)
おじいさんは公園を散歩します。 {Noun,Particle,Noun,Particle,Vb} # The old man walks in the park.  (おじい|さん)

# a particle or neighbour fused on
駅の前に銀行があります。 {Noun,Particle,Noun,Particle,Noun,Particle,Vb} # There is a bank in front of the station.  (前に as one term)
今何時ですか。 {Noun,QuestionWord,Noun,Vb,Particle} # What time is it now?  (今何時 as one term)

# ===== level 2: slightly longer sentences =====

# at home
弟は新しいゲームを買って、夜遅くまで遊んでいました。 {Noun,Particle,Adj,Noun,Particle,Vb,Noun,Adv,Particle,Vb,Vb} # My younger brother bought a new game and played until late at night.
祖父は毎朝庭の小さな畑で野菜を育てています。 {Noun,Particle,Date,Noun,Particle,Adj,Noun,Particle,Noun,Particle,Vb,Vb} # My grandfather grows vegetables every morning in the small field in the garden.
洗濯機が壊れたので、近くのコインランドリーに行きました。 {Noun,Particle,Vb,Particle,Noun,Particle,Noun,Particle,Vb} # The washing machine broke, so I went to the nearby laundromat.
母が焼いた甘いパンは家族みんなに人気があります。 {Noun,Particle,Vb,Adj,Noun,Particle,Noun,Noun,Particle,Noun,Particle,Vb} # The sweet bread my mother baked is popular with the whole family.
引っ越してから、部屋の壁に好きな絵を飾りました。 {Vb,Particle,Noun,Particle,Noun,Particle,Adj,Particle,Noun,Particle,Vb} # After moving, I hung my favourite pictures on the wall of my room.
古い冷蔵庫を捨てて、大きいのを注文しました。 {Adj,Noun,Particle,Vb,Adj,Particle,Particle,Vb} # I threw away the old fridge and ordered a big one.
玄関の電球が切れたから、新しいのに替えてください。 {Noun,Particle,Noun,Particle,Vb,Particle,Adj,Particle,Particle,Vb,Vb} # The light bulb in the entrance has burned out, so please change it for a new one.
姉は料理をしながら、ラジオのニュースを聞いています。 {Noun,Particle,Noun,Particle,Vb,Noun,Particle,Noun,Particle,Vb,Vb} # My older sister listens to the news on the radio while cooking.
寒い日は暖かい毛布を二枚かけて寝ます。 {Adj,Noun,Particle,Adj,Noun,Particle,Val,Noun,Vb,Vb} # On cold days I sleep under two warm blankets.
このアパートは駅から近くて、家賃もあまり高くないです。 {Det,Noun,Particle,Noun,Particle,Adj,Noun,Particle,Adv,Adj,Vb} # This apartment is close to the station, and the rent is not very high either.
掃除が終わったら、一緒にお茶を飲みましょう。 {Noun,Particle,Vb,Noun,Particle,Noun,Particle,Vb} # When the cleaning is finished, let's have tea together.
隣の部屋から大きな音楽が聞こえます。 {Noun,Particle,Noun,Particle,Adj,Noun,Particle,Vb} # I can hear loud music from the next room.
窓の外に白い猫が静かに座っています。 {Noun,Particle,Noun,Particle,Adj,Noun,Particle,Adv,Vb,Vb} # A white cat is sitting quietly outside the window.
祖母は古い写真を見ながら、昔の話をしてくれました。 {Noun,Particle,Adj,Noun,Particle,Vb,Noun,Particle,Noun,Particle,Vb,Vb} # My grandmother told me stories of the old days while looking at old photos.
台所の棚にきれいな皿を並べました。 {Noun,Particle,Noun,Particle,Adj,Particle,Noun,Particle,Vb} # I lined up the pretty plates on the kitchen shelf.
父は週末に車を洗って、庭の草を刈ります。 {Noun,Particle,Date,Particle,Noun,Particle,Vb,Noun,Particle,Noun,Particle,Vb} # On weekends my father washes the car and cuts the grass in the garden.
寝る前に熱いシャワーを浴びるのが好きです。 {Vb,Noun,Particle,Adj,Noun,Particle,Vb,Particle,Particle,Adj,Vb} # I like taking a hot shower before going to bed.
妹の机の上には漫画がたくさん積んであります。 {Noun,Particle,Noun,Particle,Noun,Particle,Particle,Noun,Particle,Adv,Vb,Vb} # There are lots of comics piled up on my younger sister's desk.
エアコンの音がうるさくて、昨夜はよく眠れませんでした。 {Noun,Particle,Noun,Particle,Adj,Date,Particle,Adv,Vb} # The air conditioner was noisy, and I could not sleep well last night.
鍵を忘れたので、家に入ることができませんでした。 {Noun,Particle,Vb,Particle,Noun,Particle,Vb,Noun,Particle,Vb} # I forgot my key, so I could not get into the house.

# food and cooking
この店の辛いカレーは学生にとても人気があります。 {Det,Noun,Particle,Adj,Noun,Particle,Noun,Particle,Adv,Noun,Particle,Vb} # This shop's spicy curry is very popular with students.
昼ご飯に温かいうどんと小さいおにぎりを食べました。 {Noun,Particle,Adj,Noun,Particle,Adj,Noun,Particle,Vb} # For lunch I ate warm udon and a small rice ball.
冷たいビールを飲みながら、友達と焼き鳥を食べました。 {Adj,Noun,Particle,Vb,Noun,Particle,Noun,Particle,Vb} # I ate grilled chicken with a friend while drinking cold beer.
母は新鮮な魚を買って、美味しい刺身を作りました。 {Noun,Particle,Adj,Particle,Noun,Particle,Vb,Adj,Noun,Particle,Vb} # My mother bought fresh fish and made delicious sashimi.
甘いものが好きなので、毎日チョコレートを食べてしまいます。 {Adj,Noun,Particle,Adj,Particle,Particle,Date,Noun,Particle,Vb,Vb} # I like sweet things, so I end up eating chocolate every day.
このスープは少し塩辛いから、水を足してください。 {Det,Noun,Particle,Adv,Adj,Particle,Noun,Particle,Vb,Vb} # This soup is a little salty, so please add some water.
朝は時間がないので、バナナだけ食べて出かけます。 {Noun,Particle,Noun,Particle,Vb,Particle,Noun,Particle,Vb,Vb} # I have no time in the morning, so I eat only a banana and go out.
野菜を細かく切って、弱い火でゆっくり煮ます。 {Noun,Particle,Adv,Vb,Adj,Noun,Particle,Adv,Vb} # I chop the vegetables finely and simmer them slowly over a low heat.
祖母が作る味噌汁はレストランのより美味しいです。 {Noun,Particle,Vb,Noun,Particle,Noun,Particle,Particle,Adj,Vb} # The miso soup my grandmother makes is tastier than a restaurant's.
肉より魚のほうが体にいいと思います。 {Noun,Particle,Noun,Particle,Noun,Particle,Noun,Particle,Adj,Particle,Vb} # I think fish is better for the body than meat.
このケーキは砂糖が少なくて、あまり甘くないです。 {Det,Noun,Particle,Noun,Particle,Adj,Adv,Adj,Vb} # This cake has little sugar and is not very sweet.
お腹が空いたので、駅の近くでラーメンを食べました。 {Noun,Particle,Vb,Particle,Noun,Particle,Noun,Particle,Noun,Particle,Vb} # I was hungry, so I ate ramen near the station.
彼は辛い料理が苦手で、いつも甘いカレーを頼みます。 {Noun,Particle,Adj,Noun,Particle,Adj,Vb,Adv,Adj,Noun,Particle,Vb} # He is not good with spicy food and always orders mild curry.
熱いコーヒーに砂糖を二つ入れて飲みます。 {Adj,Noun,Particle,Noun,Particle,Val,Vb,Vb} # I put two sugars in hot coffee and drink it.
日本に来てから、納豆を食べられるようになりました。 {Noun,Particle,Vb,Particle,Noun,Particle,Vb,Noun,Particle,Vb} # Since coming to Japan, I have become able to eat natto.
夕食の後で、家族と果物を食べながら話します。 {Noun,Particle,Noun,Particle,Noun,Particle,Noun,Particle,Vb,Vb} # After dinner, I talk with my family while eating fruit.
このパン屋は朝早くから開いていて、いつも混んでいます。 {Det,Noun,Particle,Noun,Adv,Particle,Vb,Vb,Adv,Vb,Vb} # This bakery is open from early morning and is always crowded.
レシピを見ながら、初めて餃子を作ってみました。 {Noun,Particle,Vb,Adv,Noun,Particle,Vb,Vb} # I tried making dumplings for the first time while looking at a recipe.
友達が勧めてくれた店の天ぷらは本当に美味しかったです。 {Noun,Particle,Vb,Vb,Noun,Particle,Noun,Particle,Adv,Adj,Vb} # The tempura at the shop my friend recommended was really delicious.
もう少し安ければ、毎日この弁当を買います。 {Adv,Adv,Adj,Date,Det,Noun,Particle,Vb} # If it were a little cheaper, I would buy this boxed lunch every day.

# work
新しい上司は厳しいけど、とても親切な人です。 {Adj,Noun,Particle,Adj,Particle,Adv,Adj,Particle,Noun,Vb} # My new boss is strict, but a very kind person.
会議の資料を準備してから、部長にメールを送りました。 {Noun,Particle,Noun,Particle,Vb,Particle,Noun,Particle,Noun,Particle,Vb} # After preparing the materials for the meeting, I sent an email to the department head.
今週は仕事が多くて、毎晩遅くまで働いています。 {Date,Particle,Noun,Particle,Adj,Date,Adv,Particle,Vb,Vb} # There is a lot of work this week, and I am working until late every night.
彼女は英語と中国語が話せるので、海外の客を担当しています。 {Noun,Particle,Noun,Particle,Noun,Particle,Vb,Particle,Noun,Particle,Noun,Particle,Vb,Vb} # She can speak English and Chinese, so she is in charge of overseas customers.
忙しいときは昼休みも短くなります。 {Adj,Noun,Particle,Noun,Noun,Particle,Adv,Vb} # When it is busy, the lunch break gets shorter too.
来月から大阪の支店で働くことになりました。 {Date,Particle,Noun,Particle,Noun,Particle,Vb,Noun,Particle,Vb} # It has been decided that I will work at the Osaka branch from next month.
コピー機の使い方が分からないので、教えてください。 {Noun,Particle,Noun,Particle,Vb,Particle,Vb,Vb} # I do not know how to use the copier, so please show me.
彼は毎朝誰よりも早く会社に来ます。 {Noun,Particle,Date,QuestionWord,Particle,Particle,Adv,Noun,Particle,Vb} # He comes to the office earlier than anyone every morning.
長い会議がやっと終わって、みんな疲れた顔をしています。 {Adj,Noun,Particle,Adv,Vb,Noun,Vb,Noun,Particle,Vb,Vb} # The long meeting has finally ended, and everyone looks tired.
給料が上がったら、もっと広い部屋に引っ越したいです。 {Noun,Particle,Vb,Adv,Adj,Noun,Particle,Vb,Vb} # If my salary goes up, I want to move to a bigger room.
新しいパソコンは前のよりずっと速くて便利です。 {Adj,Noun,Particle,Noun,Particle,Particle,Adv,Adj,Adj,Vb} # The new computer is much faster and more convenient than the previous one.
電話で話すより、直接会って説明したほうがいいです。 {Noun,Particle,Vb,Particle,Adv,Vb,Vb,Noun,Particle,Adj,Vb} # It is better to meet and explain in person than to talk on the phone.
締め切りまで三日しかないから、今日は残業します。 {Noun,Particle,Val,Noun,Particle,Vb,Particle,Date,Particle,Vb} # There are only three days until the deadline, so I will work overtime today.
この仕事は大変だけど、意味があると思います。 {Det,Noun,Particle,Adj,Vb,Particle,Noun,Particle,Vb,Particle,Vb} # This job is hard, but I think it is meaningful.
同僚と協力して、難しい問題を解決しました。 {Noun,Particle,Vb,Adj,Noun,Particle,Vb} # I worked together with my colleagues and solved a difficult problem.
社長の長い話を聞いている間に、眠くなりました。 {Noun,Particle,Adj,Noun,Particle,Vb,Vb,Noun,Particle,Adv,Vb} # While listening to the president's long talk, I got sleepy.
明日の朝までにこの報告書を書かなければなりません。 {Date,Particle,Noun,Particle,Particle,Det,Noun,Particle,Vb,Vb} # I have to write this report by tomorrow morning.
彼は経験が少ないのに、仕事がとても丁寧です。 {Noun,Particle,Noun,Particle,Adj,Particle,Noun,Particle,Adv,Adj,Vb} # Although he has little experience, his work is very careful.

# school
難しい漢字を何回も書いて覚えました。 {Adj,Noun,Particle,QuestionWord,Noun,Particle,Vb,Vb} # I memorised the difficult kanji by writing them many times.
試験の前の晩は遅くまで図書館で勉強しました。 {Noun,Particle,Noun,Particle,Noun,Particle,Adv,Particle,Noun,Particle,Vb} # The night before the exam, I studied at the library until late.
先生が黒板に書いた文をノートに写してください。 {Noun,Particle,Noun,Particle,Vb,Noun,Particle,Noun,Particle,Vb,Vb} # Please copy the sentence the teacher wrote on the blackboard into your notebook.
数学は苦手だけど、歴史の授業は面白いと思います。 {Noun,Particle,Adj,Vb,Particle,Noun,Particle,Noun,Particle,Adj,Particle,Vb} # I am bad at maths, but I think history class is interesting.
友達に借りた辞書を電車の中に忘れてしまいました。 {Noun,Particle,Vb,Noun,Particle,Noun,Particle,Noun,Particle,Vb,Vb} # I left the dictionary I borrowed from a friend on the train.
宿題を出すのを忘れて、先生に注意されました。 {Noun,Particle,Vb,Particle,Particle,Vb,Noun,Particle,Vb} # I forgot to hand in my homework and was warned by the teacher.
留学生の友達に日本の文化について説明しました。 {Noun,Particle,Noun,Particle,Noun,Particle,Noun,Particle,Vb,Vb} # I explained Japanese culture to my exchange-student friend.
分からない言葉があったら、すぐ辞書で調べます。 {Vb,Noun,Particle,Vb,Adv,Noun,Particle,Vb} # If there is a word I do not understand, I look it up in the dictionary right away.
この大学には外国から来た学生がたくさんいます。 {Det,Noun,Particle,Particle,Noun,Particle,Vb,Noun,Particle,Adv,Vb} # There are many students at this university who came from abroad.
発表の練習をしているとき、とても緊張しました。 {Noun,Particle,Noun,Particle,Vb,Vb,Noun,Adv,Vb} # When I was practising my presentation, I got very nervous.
兄は毎晩十二時まで英語の単語を覚えています。 {Noun,Particle,Date,Val,Noun,Particle,Noun,Particle,Noun,Particle,Vb,Vb} # My older brother memorises English words until twelve every night.
体育の授業で速く走る方法を習いました。 {Noun,Particle,Noun,Particle,Adv,Vb,Noun,Particle,Vb} # In gym class I learned a way to run fast.
卒業したら、小学校の先生になりたいです。 {Vb,Noun,Particle,Noun,Particle,Vb,Vb} # After I graduate, I want to become an elementary school teacher.
質問がある人は手を上げてください。 {Noun,Particle,Vb,Noun,Particle,Noun,Particle,Vb,Vb} # Anyone who has a question, please raise your hand.
彼女はクラスで一番背が高くて、バスケットボールが上手です。 {Noun,Particle,Noun,Particle,Adv,Noun,Particle,Adj,Noun,Particle,Adj,Vb} # She is the tallest in the class and is good at basketball.
昨日習った文法をもう一度復習しました。 {Date,Vb,Noun,Particle,Adv,Val,Noun,Vb} # I reviewed once more the grammar I learned yesterday.
寝坊して、朝の授業に遅れてしまいました。 {Vb,Noun,Particle,Noun,Particle,Vb,Vb} # I overslept and was late for the morning class.
図書館で借りた小説は思ったより長かったです。 {Noun,Particle,Vb,Noun,Particle,Vb,Particle,Adj,Vb} # The novel I borrowed from the library was longer than I thought.

# travel
京都の古い寺をゆっくり歩いて回りました。 {Noun,Particle,Adj,Noun,Particle,Adv,Vb,Vb} # I walked slowly around the old temples of Kyoto.
飛行機の窓から白い雲と青い海が見えました。 {Noun,Particle,Noun,Particle,Adj,Noun,Particle,Adj,Noun,Particle,Vb} # From the airplane window I could see white clouds and the blue sea.
駅からホテルまで重い荷物を持って歩きました。 {Noun,Particle,Noun,Particle,Adj,Noun,Particle,Vb,Vb} # I walked from the station to the hotel carrying heavy luggage.
来年の夏、家族と北海道へ行くつもりです。 {Date,Particle,Noun,Noun,Particle,Noun,Particle,Vb,Noun,Vb} # Next summer I plan to go to Hokkaido with my family.
海外旅行に行く前に、新しいかばんを買いたいです。 {Noun,Noun,Particle,Vb,Noun,Particle,Adj,Noun,Particle,Vb,Vb} # Before going on a trip abroad, I want to buy a new bag.
道に迷ったとき、親切な人が駅まで案内してくれました。 {Noun,Particle,Vb,Noun,Adj,Particle,Noun,Particle,Noun,Particle,Vb,Vb} # When I got lost, a kind person showed me the way to the station.
新幹線はバスより高いけど、ずっと速いです。 {Noun,Particle,Noun,Particle,Adj,Particle,Adv,Adj,Vb} # The bullet train is more expensive than the bus, but much faster.
窓から富士山が見える部屋を予約しました。 {Noun,Particle,Noun,Particle,Vb,Noun,Particle,Vb} # I booked a room from which Mount Fuji can be seen from the window.
空港に着いたら、すぐ母に電話するつもりです。 {Noun,Particle,Vb,Adv,Noun,Particle,Vb,Noun,Vb} # When I arrive at the airport, I intend to call my mother right away.
温泉に入った後で、冷たい牛乳を飲みました。 {Noun,Particle,Vb,Noun,Particle,Adj,Noun,Particle,Vb} # After bathing in the hot spring, I drank cold milk.
この町は静かで、海の景色がとてもきれいです。 {Det,Noun,Particle,Adj,Vb,Noun,Particle,Noun,Particle,Adv,Adj,Vb} # This town is quiet, and the view of the sea is very pretty.
切符をなくしたので、駅員に相談しました。 {Noun,Particle,Vb,Particle,Noun,Particle,Vb} # I lost my ticket, so I asked the station staff for advice.
沖縄の海は写真で見たよりずっと青かったです。 {Noun,Particle,Noun,Particle,Noun,Particle,Vb,Particle,Adv,Adj,Vb} # The sea in Okinawa was much bluer than I had seen in photos.
雨が降っていたから、博物館で半日過ごしました。 {Noun,Particle,Vb,Vb,Particle,Noun,Particle,Noun,Vb} # It was raining, so I spent half a day at the museum.
電車が遅れて、予約したバスに乗れませんでした。 {Noun,Particle,Vb,Vb,Noun,Particle,Vb} # The train was late, and I could not get on the bus I had booked.
旅館の人が地元の有名な料理を出してくれました。 {Noun,Particle,Noun,Particle,Noun,Particle,Adj,Particle,Noun,Particle,Vb,Vb} # The people at the inn served us a famous local dish.
一人で外国を旅行したことはまだありません。 {Noun,Particle,Noun,Particle,Vb,Noun,Particle,Adv,Vb} # I have never travelled abroad alone yet.
地図を見ても、美術館の場所が分かりませんでした。 {Noun,Particle,Vb,Particle,Noun,Particle,Noun,Particle,Vb} # Even looking at the map, I could not find where the art museum was.

# weather and nature
今朝は冷たい風が強く吹いています。 {Date,Particle,Adj,Noun,Particle,Adv,Vb,Vb} # A cold wind is blowing hard this morning.
台風が近づいているので、早く家に帰りましょう。 {Noun,Particle,Vb,Vb,Particle,Adv,Noun,Particle,Vb} # A typhoon is approaching, so let's go home early.
春になると、公園の桜がきれいに咲きます。 {Noun,Particle,Vb,Particle,Noun,Particle,Noun,Particle,Adv,Vb} # When spring comes, the cherry trees in the park bloom beautifully.
昨夜の大雨で、川の水がかなり増えました。 {Date,Particle,Noun,Particle,Noun,Particle,Noun,Particle,Adv,Vb} # With last night's heavy rain, the water in the river rose quite a lot.
山の上は空気が冷たくて、星がよく見えます。 {Noun,Particle,Noun,Particle,Noun,Particle,Adj,Noun,Particle,Adv,Vb} # On top of the mountain the air is cold and the stars are easy to see.
今年の夏は去年より暑くなると思います。 {Date,Particle,Noun,Particle,Date,Particle,Adv,Vb,Particle,Vb} # I think this summer will be hotter than last year.
雪がたくさん積もったら、子供たちと雪だるまを作ります。 {Noun,Particle,Adv,Vb,Noun,Particle,Noun,Noun,Particle,Vb} # If a lot of snow piles up, I will make a snowman with the children.
曇っているけど、雨は降らないと思います。 {Vb,Vb,Particle,Noun,Particle,Vb,Particle,Vb} # It is cloudy, but I do not think it will rain.
秋の山は赤い葉と黄色い葉でとても美しいです。 {Noun,Particle,Noun,Particle,Adj,Noun,Particle,Adj,Noun,Particle,Adv,Adj,Vb} # The mountains in autumn are very beautiful with red and yellow leaves.
庭の木に小さい鳥が三羽止まっています。 {Noun,Particle,Noun,Particle,Adj,Noun,Particle,Val,Noun,Vb,Vb} # Three small birds are perched on the tree in the garden.
梅雨の間は洗濯物がなかなか乾きません。 {Noun,Particle,Noun,Particle,Noun,Particle,Adv,Vb} # During the rainy season the laundry does not dry easily.
朝は晴れていたのに、午後から急に雨が降ってきました。 {Noun,Particle,Vb,Vb,Particle,Noun,Particle,Adv,Noun,Particle,Vb,Vb} # It was sunny in the morning, but from the afternoon it suddenly started to rain.
海の近くに住んでいるので、毎朝波の音が聞こえます。 {Noun,Particle,Noun,Particle,Vb,Vb,Particle,Date,Noun,Particle,Noun,Particle,Vb} # I live near the sea, so I can hear the sound of the waves every morning.
冬の朝は暗くて寒いから、起きるのが大変です。 {Noun,Particle,Noun,Particle,Adj,Adj,Particle,Vb,Particle,Particle,Adj,Vb} # Winter mornings are dark and cold, so getting up is hard.
森の中を歩いていると、珍しい花を見つけました。 {Noun,Particle,Noun,Particle,Vb,Vb,Particle,Adj,Noun,Particle,Vb} # While walking in the forest, I found a rare flower.
夕方になると、涼しい風が窓から入ってきます。 {Noun,Particle,Vb,Particle,Adj,Noun,Particle,Noun,Particle,Vb,Vb} # When evening comes, a cool breeze comes in through the window.

# health
頭が痛いので、薬を飲んで早く寝ます。 {Noun,Particle,Adj,Particle,Noun,Particle,Vb,Adv,Vb} # I have a headache, so I will take medicine and go to bed early.
医者に甘いものを食べすぎないように言われました。 {Noun,Particle,Adj,Noun,Particle,Vb,Noun,Particle,Vb} # I was told by the doctor not to eat too many sweet things.
風邪をひいたときは、温かいスープを飲むといいです。 {Noun,Particle,Vb,Noun,Particle,Adj,Noun,Particle,Vb,Particle,Adj,Vb} # When you catch a cold, it is good to drink warm soup.
毎朝三十分ぐらい公園を走るようにしています。 {Date,Val,Noun,Particle,Noun,Particle,Vb,Noun,Particle,Vb,Vb} # I try to run in the park for about thirty minutes every morning.
歯が痛くて、昨日は何も食べられませんでした。 {Noun,Particle,Adj,Date,Particle,QuestionWord,Particle,Vb} # My tooth hurt, and I could not eat anything yesterday.
最近よく眠れないので、寝る前に本を読むことにしました。 {.,Adv,Vb,Particle,Vb,Noun,Particle,Noun,Particle,Vb,Noun,Particle,Vb} # I have not been sleeping well lately, so I decided to read a book before bed.
病院の待合室で一時間以上待ちました。 {Noun,Particle,Noun,Particle,Val,Noun,Noun,Vb} # I waited in the hospital waiting room for more than an hour.
熱が下がったら、少し外を散歩してもいいですか。 {Noun,Particle,Vb,Adv,Noun,Particle,Vb,Particle,Adj,Vb,Particle} # When my fever goes down, may I take a short walk outside?
祖父は八十歳ですが、毎日元気に畑で働いています。 {Noun,Particle,Val,Noun,Vb,Particle,Date,Adv,Noun,Particle,Vb,Vb} # My grandfather is eighty, but he works energetically in the field every day.
重い箱を持ったので、腰が痛くなりました。 {Adj,Noun,Particle,Vb,Particle,Noun,Particle,Adv,Vb} # I carried a heavy box, so my lower back started to hurt.
目が疲れたときは、遠くの緑を見るようにしています。 {Noun,Particle,Vb,Noun,Particle,Noun,Particle,Noun,Particle,Vb,Noun,Particle,Vb,Vb} # When my eyes are tired, I try to look at greenery in the distance.
手をよく洗ってから、食事をしてください。 {Noun,Particle,Adv,Vb,Particle,Noun,Particle,Vb,Vb} # Please wash your hands well before eating.
彼は階段で転んで、右の足を折りました。 {Noun,Particle,Noun,Particle,Vb,Noun,Particle,Noun,Particle,Vb} # He fell on the stairs and broke his right leg.
健康のために、甘い飲み物をやめることにしました。 {Noun,Particle,Noun,Particle,Adj,Noun,Particle,Vb,Noun,Particle,Vb} # For my health, I decided to give up sweet drinks.
この薬は食事の後で飲まなければなりません。 {Det,Noun,Particle,Noun,Particle,Noun,Particle,Vb,Vb} # This medicine must be taken after meals.
運動を始めてから、体が軽くなったと思います。 {Noun,Particle,Vb,Particle,Noun,Particle,Adv,Vb,Particle,Vb} # Since I started exercising, I think my body has become lighter.

# shopping
この青いシャツはあの白いのより少し高いです。 {Det,Adj,Noun,Particle,Det,Adj,Particle,Particle,Adv,Adj,Vb} # This blue shirt is a little more expensive than that white one.
デパートで母の誕生日のプレゼントを探しています。 {Noun,Particle,Noun,Particle,Noun,Particle,Noun,Particle,Vb,Vb} # I am looking for a birthday present for my mother at the department store.
もう少し大きいサイズがあったら、見せてください。 {Adv,Adv,Adj,Noun,Particle,Vb,Vb,Vb} # If you have a slightly bigger size, please show me.
この靴は軽くて歩きやすいので、二足買いました。 {Det,Noun,Particle,Adj,Adj,Particle,Val,Noun,Vb} # These shoes are light and easy to walk in, so I bought two pairs.
安いのを買おうと思いましたが、結局高いのを選びました。 {Adj,Particle,Particle,Vb,Particle,Vb,Particle,Adv,Adj,Particle,Particle,Vb} # I meant to buy the cheap one, but in the end I chose the expensive one.
財布を家に忘れたので、友達に千円借りました。 {Noun,Particle,Noun,Particle,Vb,Particle,Noun,Particle,Val,Noun,Vb} # I left my wallet at home, so I borrowed a thousand yen from a friend.
この店は品物が多くて、値段も安いです。 {Det,Noun,Particle,Noun,Particle,Adj,Noun,Particle,Adj,Vb} # This shop has many goods, and the prices are low too.
試着してみたけど、少し小さかったので買いませんでした。 {Vb,Vb,Particle,Adv,Adj,Particle,Vb} # I tried it on, but it was a little small, so I did not buy it.
インターネットで注文した本が今朝届きました。 {Noun,Particle,Vb,Noun,Particle,Date,Vb} # The book I ordered on the internet arrived this morning.
新しいスマホが欲しいけど、まだお金が足りません。 {Adj,Noun,Particle,Adj,Particle,Adv,Noun,Particle,Vb} # I want a new smartphone, but I do not have enough money yet.
スーパーで卵と牛乳と安い肉を買って帰りました。 {Noun,Particle,Noun,Particle,Noun,Particle,Adj,Noun,Particle,Vb,Vb} # I bought eggs, milk and cheap meat at the supermarket and went home.
店員に勧められた黒いコートを買うことにしました。 {Noun,Particle,Vb,Adj,Noun,Particle,Vb,Noun,Particle,Vb} # I decided to buy the black coat the clerk recommended.
このかばんは丈夫で、色も形も気に入りました。 {Det,Noun,Particle,Adj,Vb,Noun,Particle,Noun,Particle,Noun,Particle,Vb} # This bag is sturdy, and I like both its colour and its shape.
赤い傘と青い傘のどちらがいいですか。 {Adj,Noun,Particle,Adj,Noun,Particle,QuestionWord,Particle,Adj,Vb,Particle} # Which is better, the red umbrella or the blue umbrella?
週末の市場は新鮮な野菜が安く買えます。 {Date,Particle,Noun,Particle,Adj,Particle,Noun,Particle,Adv,Vb} # At the weekend market you can buy fresh vegetables cheaply.
古い自転車を売って、そのお金で新しいのを買います。 {Adj,Noun,Particle,Vb,Det,Noun,Particle,Adj,Particle,Particle,Vb} # I will sell my old bicycle and buy a new one with that money.

# family and people
兄は背が高くて、父によく似ています。 {Noun,Particle,Noun,Particle,Adj,Noun,Particle,Adv,Vb,Vb} # My older brother is tall and looks a lot like my father.
祖母は九十歳ですが、耳も目もまだいいです。 {Noun,Particle,Val,Noun,Vb,Particle,Noun,Particle,Noun,Particle,Adv,Adj,Vb} # My grandmother is ninety, but her ears and eyes are still good.
妹は小さいときから絵を描くのが好きでした。 {Noun,Particle,Adj,Noun,Particle,Noun,Particle,Vb,Particle,Particle,Adj,Vb} # My younger sister has liked drawing pictures since she was small.
両親は田舎の古い家に静かに暮らしています。 {Noun,Particle,Noun,Particle,Adj,Noun,Particle,Adv,Vb,Vb} # My parents live quietly in an old house in the countryside.
姉が結婚してから、家が少し寂しくなりました。 {Noun,Particle,Vb,Particle,Noun,Particle,Adv,Adv,Vb} # Since my older sister got married, the house has become a little lonely.
父は若いころ、長い髪でギターを弾いていました。 {Noun,Particle,Adj,Noun,Adj,Noun,Particle,Noun,Particle,Vb,Vb} # When my father was young, he had long hair and played the guitar.
叔父は私が子供のとき、よく釣りに連れて行ってくれました。 {Noun,Particle,Noun,Particle,Noun,Particle,Noun,Adv,Noun,Particle,Vb,Vb,Vb} # When I was a child, my uncle often took me fishing.
息子は野菜が嫌いで、肉ばかり食べます。 {Noun,Particle,Noun,Particle,Adj,Vb,Noun,Particle,Vb} # My son dislikes vegetables and eats nothing but meat.
娘が初めて歩いた日のことを今でも覚えています。 {Noun,Particle,Adv,Vb,Noun,Particle,Noun,Particle,Noun,Particle,Vb,Vb} # I still remember the day my daughter first walked.
彼の奥さんは明るくて、誰とでもすぐ友達になります。 {Noun,Particle,Noun,Particle,Adj,QuestionWord,Particle,Particle,Adv,Noun,Particle,Vb} # His wife is cheerful and quickly makes friends with anyone.
母に電話すると、いつも体に気をつけてと言われます。 {Noun,Particle,Vb,Particle,Adv,Noun,Particle,Noun,Particle,Vb,Particle,Vb} # Whenever I phone my mother, she always tells me to take care of myself.
弟は私より三つ若いけど、私よりずっと背が高いです。 {Noun,Particle,Noun,Particle,Val,Adj,Particle,Noun,Particle,Adv,Noun,Particle,Adj,Vb} # My younger brother is three years younger than me, but much taller than me.
祖父が使っていた古い時計を今は私が使っています。 {Noun,Particle,Vb,Vb,Adj,Noun,Particle,Noun,Particle,Noun,Particle,Vb,Vb} # I now use the old watch my grandfather used to use.
友達の赤ちゃんはよく笑って、本当にかわいいです。 {Noun,Particle,Noun,Particle,Adv,Vb,Adv,Adj,Vb} # My friend's baby laughs a lot and is really cute.
家族みんなで祖母の誕生日を祝いました。 {Noun,Noun,Particle,Noun,Particle,Noun,Particle,Vb} # The whole family celebrated my grandmother's birthday.
彼女は優しくて頭もいいので、みんなに好かれています。 {Noun,Particle,Adj,Noun,Particle,Adj,Particle,Noun,Particle,Vb,Vb} # She is kind and smart too, so she is liked by everyone.

# around town
駅の前に新しい大きな本屋ができました。 {Noun,Particle,Noun,Particle,Adj,Adj,Noun,Particle,Vb} # A big new bookshop has opened in front of the station.
この道をまっすぐ行って、次の角を右に曲がってください。 {Det,Noun,Particle,Adv,Vb,Noun,Particle,Noun,Particle,Noun,Particle,Vb,Vb} # Go straight along this road and turn right at the next corner.
図書館の隣にある小さな喫茶店で友達を待っています。 {Noun,Particle,Noun,Particle,Vb,Adj,Noun,Particle,Noun,Particle,Vb,Vb} # I am waiting for a friend at the small coffee shop next to the library.
この町は昔より人が増えて、にぎやかになりました。 {Det,Noun,Particle,Noun,Particle,Noun,Particle,Vb,Adv,Vb} # This town has more people than before and has become lively.
川のそばの公園で子供たちが楽しく遊んでいます。 {Noun,Particle,Noun,Particle,Noun,Particle,Noun,Particle,Adv,Vb,Vb} # Children are playing happily in the park beside the river.
郵便局はあの高いビルの後ろにあります。 {Noun,Particle,Det,Adj,Noun,Particle,Noun,Particle,Vb} # The post office is behind that tall building.
夜になると、この通りは明るくて安全です。 {Noun,Particle,Vb,Particle,Det,Noun,Particle,Adj,Adj,Vb} # At night this street is bright and safe.
古い映画館がなくなって、新しいスーパーになりました。 {Adj,Noun,Particle,Adv,Vb,Adj,Noun,Particle,Vb} # The old cinema is gone and has become a new supermarket.
バスがなかなか来ないので、駅まで歩くことにしました。 {Noun,Particle,Adv,Vb,Particle,Noun,Particle,Vb,Noun,Particle,Vb} # The bus just would not come, so I decided to walk to the station.
市役所の近くに静かできれいな公園があります。 {Noun,Particle,Noun,Particle,Adj,Vb,Adj,Particle,Noun,Particle,Vb} # Near the city hall there is a quiet, pretty park.
この橋を渡ると、左に白い教会が見えます。 {Det,Noun,Particle,Vb,Particle,Noun,Particle,Adj,Noun,Particle,Vb} # When you cross this bridge, you can see a white church on the left.
駅まで自転車で十分ぐらいかかります。 {Noun,Particle,Noun,Particle,Val,Noun,Particle,Vb} # It takes about ten minutes to the station by bicycle.
この辺には安くて美味しい食堂がたくさんあります。 {Det,Noun,Particle,Particle,Adj,Adj,Noun,Particle,Adv,Vb} # Around here there are many cheap and tasty diners.
交差点で信号が変わるのを待っています。 {Noun,Particle,Noun,Particle,Vb,Particle,Particle,Vb,Vb} # I am waiting at the intersection for the light to change.
昨日できた新しい道は広くて走りやすいです。 {Date,Vb,Adj,Noun,Particle,Adj,Adj,Vb} # The new road that was finished yesterday is wide and easy to drive on.
この町の祭りには毎年たくさんの人が来ます。 {Det,Noun,Particle,Noun,Particle,Particle,Date,Adv,Particle,Noun,Particle,Vb} # Many people come to this town's festival every year.

# leisure
週末は友達と山に登って、きれいな景色を見ました。 {Date,Particle,Noun,Particle,Noun,Particle,Vb,Adj,Particle,Noun,Particle,Vb} # On the weekend I climbed a mountain with friends and saw beautiful scenery.
彼はギターを弾きながら、古い歌を歌いました。 {Noun,Particle,Noun,Particle,Vb,Adj,Noun,Particle,Vb} # He sang an old song while playing the guitar.
昨日見た映画は長かったけど、最後まで面白かったです。 {Date,Vb,Noun,Particle,Adj,Particle,Noun,Particle,Adj,Vb} # The movie I saw yesterday was long, but it was interesting to the end.
暇なときは、好きな音楽を聞きながら絵を描きます。 {Adj,Particle,Noun,Particle,Adj,Particle,Noun,Particle,Vb,Noun,Particle,Vb} # When I am free, I draw pictures while listening to music I like.
子供のころ、毎日暗くなるまで外で遊びました。 {Noun,Particle,Noun,Date,Adv,Vb,Particle,Noun,Particle,Vb} # When I was a child, I played outside every day until it got dark.
最近始めた水泳は思ったより難しいです。 {.,Vb,Noun,Particle,Vb,Particle,Adj,Vb} # Swimming, which I started recently, is harder than I thought.
姉にもらった小説を一晩で全部読んでしまいました。 {Noun,Particle,Vb,Noun,Particle,Val,Noun,Particle,Adv,Vb,Vb} # I read the whole novel my older sister gave me in one night.
友達と海で泳いだり、砂浜で遊んだりしました。 {Noun,Particle,Noun,Particle,Vb,Noun,Particle,Vb,Vb} # I swam in the sea and played on the beach with friends.
写真を撮るのが趣味で、休みの日はよく出かけます。 {Noun,Particle,Vb,Particle,Particle,Noun,Vb,Noun,Particle,Noun,Particle,Adv,Vb} # Taking photos is my hobby, and I often go out on my days off.
この歌手の新しい曲は前のよりいいと思います。 {Det,Noun,Particle,Adj,Noun,Particle,Noun,Particle,Particle,Adj,Particle,Vb} # I think this singer's new song is better than the previous one.
雨の日は家でゆっくり本を読むのが一番です。 {Noun,Particle,Noun,Particle,Noun,Particle,Adv,Noun,Particle,Vb,Particle,Particle,.,Vb} # On rainy days, reading a book slowly at home is best.
兄と二時間ぐらいテニスをして、とても疲れました。 {Noun,Particle,Val,Noun,Particle,Noun,Particle,Vb,Adv,Vb} # I played tennis with my older brother for about two hours and got very tired.
来週の土曜日、大学の友達と花見に行きます。 {Date,Particle,Date,Noun,Particle,Noun,Particle,Noun,Particle,Vb} # Next Saturday I am going cherry-blossom viewing with friends from university.
初めてスキーをしたとき、何回も転びました。 {Adv,Noun,Particle,Vb,Noun,QuestionWord,Noun,Particle,Vb} # The first time I skied, I fell over many times.
この公園は広くて静かなので、散歩にちょうどいいです。 {Det,Noun,Particle,Adj,Adj,Particle,Particle,Noun,Particle,Adv,Adj,Vb} # This park is large and quiet, so it is just right for a walk.
彼女は毎晩寝る前に三十分ぐらいピアノを練習します。 {Noun,Particle,Date,Vb,Noun,Particle,Val,Noun,Particle,Noun,Particle,Vb} # She practises the piano for about thirty minutes before bed every night.

# plans, experience and opinions
一度だけ富士山に登ったことがあります。 {Val,Noun,Particle,Noun,Particle,Vb,Noun,Particle,Vb} # I have climbed Mount Fuji just once.
大学を卒業したら、外国で働きたいと思っています。 {Noun,Particle,Vb,Noun,Particle,Vb,Particle,Vb,Vb} # After graduating from university, I am thinking I would like to work abroad.
来年はもっと広いアパートに引っ越すつもりです。 {Date,Particle,Adv,Adj,Noun,Particle,Vb,Noun,Vb} # Next year I intend to move to a bigger apartment.
子供のころ、この川でよく魚を釣ったことがあります。 {Noun,Particle,Noun,Det,Noun,Particle,Adv,Noun,Particle,Vb,Noun,Particle,Vb} # As a child I often caught fish in this river.
明日は早く起きて、朝の市場に行ってみたいです。 {Date,Particle,Adv,Vb,Noun,Particle,Noun,Particle,Vb,Vb,Vb} # Tomorrow I want to get up early and try going to the morning market.
彼はたぶん今日の会議に来ないと思います。 {Noun,Particle,Adv,Date,Particle,Noun,Particle,Vb,Particle,Vb} # I think he probably will not come to today's meeting.
いつか自分の小さな店を持ちたいです。 {QuestionWord,Particle,Noun,Particle,Adj,Noun,Particle,Vb,Vb} # Someday I want to have a small shop of my own.
この本は子供には少し難しいと思います。 {Det,Noun,Particle,Noun,Particle,Particle,Adv,Adj,Particle,Vb} # I think this book is a little difficult for children.
夏休みに祖父の家へ行く予定です。 {Noun,Noun,Particle,Noun,Particle,Noun,Particle,Vb,Noun,Vb} # I plan to go to my grandfather's house in the summer holidays.
まだ一度も外国の映画を映画館で見たことがありません。 {Adv,Val,Noun,Particle,Noun,Particle,Noun,Particle,Noun,Particle,Vb,Noun,Particle,Vb} # I have still never once seen a foreign film at the cinema.
今年こそ毎日日記を書こうと思っています。 {Date,Particle,Date,Noun,Particle,Vb,Particle,Vb,Vb} # This year for sure, I am thinking of writing a diary every day.
彼女は来月新しい会社で働き始めます。 {Noun,Particle,Date,Adj,Noun,Particle,Vb} # She starts working at a new company next month.
昔の友達に久しぶりに会えて、とてもうれしかったです。 {Noun,Particle,Noun,Particle,Adv,Vb,Adv,Adj,Vb} # I was able to meet an old friend after a long time and was very happy.
日本の古い映画をもっとたくさん見たいと思います。 {Noun,Particle,Adj,Noun,Particle,Adv,Adv,Vb,Particle,Vb} # I would like to watch many more old Japanese films.
今晩は疲れているから、早く寝るつもりです。 {Date,Particle,Vb,Vb,Particle,Adv,Vb,Noun,Vb} # I am tired tonight, so I intend to go to bed early.
この仕事が終わったら、ゆっくり温泉に行きたいです。 {Det,Noun,Particle,Vb,Adv,Noun,Particle,Vb,Vb} # When this job is finished, I want to go to a hot spring and relax.
彼が言ったことは正しいと思います。 {Noun,Particle,Vb,Noun,Particle,Adj,Particle,Vb} # I think what he said is right.
自分で作った野菜は店のより美味しいです。 {Noun,Particle,Vb,Noun,Particle,Noun,Particle,Particle,Adj,Vb} # Vegetables I grow myself are tastier than the shop's.
来週までにこの厚い本を読まなければなりません。 {Date,Particle,Particle,Det,Adj,Noun,Particle,Vb,Vb} # I have to read this thick book by next week.
小さいころ、医者になりたいと思っていました。 {Adj,Noun,Noun,Particle,Vb,Particle,Vb,Vb} # When I was small, I wanted to become a doctor.

# comparisons
今日は昨日よりずっと暖かくて、気持ちがいいです。 {Date,Particle,Date,Particle,Adv,Adj,Noun,Particle,Adj,Vb} # Today is much warmer than yesterday, and it feels good.
この部屋は私の部屋より広くて明るいです。 {Det,Noun,Particle,Noun,Particle,Noun,Particle,Adj,Adj,Vb} # This room is bigger and brighter than my room.
電車より自転車のほうが早く着くこともあります。 {Noun,Particle,Noun,Particle,Noun,Particle,Adv,Vb,Noun,Particle,Vb} # Sometimes a bicycle gets there sooner than the train.
兄は家族の中で一番料理が上手です。 {Noun,Particle,Noun,Particle,Noun,Particle,.,Noun,Particle,Adj,Vb} # My older brother is the best cook in the family.
冬より夏のほうが好きな人が多いです。 {Noun,Particle,Noun,Particle,Noun,Particle,Adj,Particle,Noun,Particle,Adj,Vb} # There are more people who like summer better than winter.
この映画は前に見たのよりずっと怖かったです。 {Det,Noun,Particle,Noun,Particle,Vb,Particle,Particle,Adv,Adj,Vb} # This movie was much scarier than the one I saw before.
東京は私の町より物の値段が高いです。 {Noun,Particle,Noun,Particle,Noun,Particle,Noun,Particle,Noun,Particle,Adj,Vb} # Prices of things are higher in Tokyo than in my town.
漢字を書くのは読むのより難しいと思います。 {Noun,Particle,Vb,Particle,Particle,Vb,Particle,Particle,Adj,Particle,Vb} # I think writing kanji is harder than reading them.
今年の冬はいつもより雪が少ないです。 {Date,Particle,Noun,Particle,Adv,Particle,Noun,Particle,Adj,Vb} # This winter there is less snow than usual.
姉は私より速く泳ぐことができます。 {Noun,Particle,Noun,Particle,Adv,Vb,Noun,Particle,Vb} # My older sister can swim faster than me.
歩くよりバスに乗ったほうが楽です。 {Vb,Particle,Noun,Particle,Vb,Noun,Particle,Adj,Vb} # Taking the bus is easier than walking.
この店のコーヒーは町で一番美味しいと思います。 {Det,Noun,Particle,Noun,Particle,Noun,Particle,.,Adj,Particle,Vb} # I think this shop's coffee is the best in town.

# reasons and conditions
雨が強く降っていたので、試合は中止になりました。 {Noun,Particle,Adv,Vb,Vb,Particle,Noun,Particle,Noun,Particle,Vb} # It was raining hard, so the game was cancelled.
お金があれば、新しい車を買いたいです。 {Noun,Particle,Vb,Adj,Noun,Particle,Vb,Vb} # If I had money, I would like to buy a new car.
時間があったら、一緒に新しい美術館へ行きませんか。 {Noun,Particle,Vb,Noun,Particle,Adj,Noun,Particle,Vb,Particle} # If you have time, won't you go to the new art museum with me?
眠いのに、隣の部屋がうるさくて眠れません。 {Adj,Particle,Noun,Particle,Noun,Particle,Adj,Vb} # I am sleepy, but the next room is noisy and I cannot sleep.
道が混んでいたから、約束の時間に遅れてしまいました。 {Noun,Particle,Vb,Vb,Particle,Noun,Particle,Noun,Particle,Vb,Vb} # The roads were crowded, so I was late for the appointed time.
暑いときは、冷たい水をたくさん飲んでください。 {Adj,Noun,Particle,Adj,Noun,Particle,Adv,Vb,Vb} # When it is hot, please drink plenty of cold water.
天気がよければ、明日は海まで歩きましょう。 {Noun,Particle,Adj,Date,Particle,Noun,Particle,Vb} # If the weather is good, let's walk to the sea tomorrow.
急いでいたので、傘を電車に忘れてしまいました。 {Vb,Vb,Particle,Noun,Particle,Noun,Particle,Vb,Vb} # I was in a hurry, so I left my umbrella on the train.
高いけど、とても便利だから買うことにしました。 {Adj,Particle,Adv,Adj,Vb,Particle,Vb,Noun,Particle,Vb} # It is expensive, but it is very convenient, so I decided to buy it.
彼は忙しいのに、いつも私の話を聞いてくれます。 {Noun,Particle,Adj,Particle,Adv,Noun,Particle,Noun,Particle,Vb,Vb} # Even though he is busy, he always listens to what I say.
薬を飲んだので、熱はもう下がりました。 {Noun,Particle,Vb,Particle,Noun,Particle,Adv,Vb} # I took medicine, so my fever has already gone down.
駅に着いたとき、電車はもう出ていました。 {Noun,Particle,Vb,Noun,Noun,Particle,Adv,Vb,Vb} # When I got to the station, the train had already left.
もし明日雨が降ったら、家で古い映画を見ましょう。 {Adv,Date,Noun,Particle,Vb,Noun,Particle,Adj,Noun,Particle,Vb} # If it rains tomorrow, let's watch an old movie at home.
練習すれば、誰でも上手に泳げるようになります。 {Vb,QuestionWord,Particle,Adv,Vb,Noun,Particle,Vb} # If you practise, anyone can become able to swim well.
寒かったから、厚いコートを着て出かけました。 {Adj,Particle,Adj,Noun,Particle,Vb,Vb} # It was cold, so I put on a thick coat and went out.
子供が寝ている間に、急いで部屋を片付けました。 {Noun,Particle,Vb,Vb,Noun,Particle,Vb,Noun,Particle,Vb} # While the child was sleeping, I hurriedly tidied the room.

# requests and permission
すみませんが、もう少しゆっくり話してください。 {Expr,Particle,Adv,Adv,Adv,Vb,Vb} # Excuse me, but please speak a little more slowly.
この古い辞書を明日まで借りてもいいですか。 {Det,Adj,Noun,Particle,Date,Particle,Vb,Particle,Adj,Vb,Particle} # May I borrow this old dictionary until tomorrow?
ここで写真を撮ってはいけません。 {Noun,Particle,Noun,Particle,Vb,Particle,Vb} # You must not take photos here.
暗くなる前に、家に帰ってください。 {Adv,Vb,Noun,Particle,Noun,Particle,Vb,Vb} # Please go home before it gets dark.
この書類に名前と住所を書いて、窓口に出してください。 {Det,Noun,Particle,Noun,Particle,Noun,Particle,Vb,Noun,Particle,Vb,Vb} # Please write your name and address on this form and hand it in at the counter.
窓を閉めてから、電気を消してください。 {Noun,Particle,Vb,Particle,Noun,Particle,Vb,Vb} # Please turn off the light after closing the window.
寒いので、ドアを閉めてくれませんか。 {Adj,Particle,Noun,Particle,Vb,Vb,Particle} # It is cold, so would you close the door?
熱いから、気をつけて食べてください。 {Adj,Particle,Noun,Particle,Vb,Vb,Vb} # It is hot, so please eat it carefully.
分からないことがあれば、いつでも聞いてください。 {Vb,Noun,Particle,Vb,QuestionWord,Particle,Vb,Vb} # If there is anything you do not understand, please ask at any time.
図書館の中では静かに話してください。 {Noun,Particle,Noun,Particle,Particle,Adv,Vb,Vb} # Please speak quietly inside the library.
この薬は一日に三回、食事の後で飲んでください。 {Det,Noun,Particle,Val,Noun,Particle,Val,Noun,Noun,Particle,Noun,Particle,Vb,Vb} # Please take this medicine three times a day, after meals.
すみません、この近くに安いホテルはありませんか。 {Expr,Det,Noun,Particle,Adj,Noun,Particle,Vb,Particle} # Excuse me, is there a cheap hotel near here?
`

test('tagger-spec:', function (t) {
  nlp.assertSpec(t, spec, here)
  t.end()
})
