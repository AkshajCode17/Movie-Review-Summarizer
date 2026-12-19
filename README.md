# Movie-Review-Summarizer
A web app that turns a movie review or plot idea into Pros, Cons and a star rating.

## Features
- Review mode: paste a review to get the top 3 pros and cons
- Plot idea mode: get pros and cons for a movie concept
- Star rating out of 5 with a sentiment meter
- Positive and negative words highlighted in your text
- Copy summary button
- Last 5 summaries saved in the browser (LocalStorage)

## How it works
The app splits the text into sentences and scores each one using lists of
positive and negative words. Words after "not" or "never" flip their score.
The best positive sentences become Pros, the worst negative ones become Cons,
and the overall balance decides the star rating.

## Technologies
HTML, CSS and vanilla JavaScript. No installation or API needed.
