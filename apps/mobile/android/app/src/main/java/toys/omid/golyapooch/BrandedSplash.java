package toys.omid.golyapooch;

import android.animation.Animator;
import android.animation.AnimatorListenerAdapter;
import android.animation.ValueAnimator;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.BitmapShader;
import android.graphics.Canvas;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.text.TextUtils;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.animation.PathInterpolator;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.TextView;
import androidx.core.content.res.ResourcesCompat;

/**
 * The branded poster splash, drawn natively so it does not wait for the WebView.
 * Mirrors the web splash: red burst (burst-red.svg), paper grain over everything
 * (grain.png at 160px), the wordmark and the tagline on a cream brush stroke.
 */
final class BrandedSplash extends FrameLayout {

    /** Wordmark width on the system splash; the hold frame must match it. */
    static final float HOLD_MARK_DP = 174f;
    /** Wordmark width once revealed (the web splash grew 174px by 1.3793). */
    private static final float MARK_DP = 240f;
    /** The tagline's top edge sits 5.4rem below the screen center. */
    private static final float COPY_OFFSET_DP = 86.4f;
    private static final float COPY_SIDE_DP = 20f;
    private static final float COPY_HEIGHT_DP = 40f;
    private static final float GRAIN_TILE_DP = 160f;

    private static final int RED = 0xFFA63232;
    private static final int RAY = 0xFF932A2B;
    private static final int INK = 0xFF211E1A;

    /** Outer points of the 20 rays in burst-red.svg; each ray starts at the center. */
    private static final float[] RAYS = {
        1350, 0, 1333, 211, 1284, 417, 1203, 613, 1092, 794, 955, 955, 794, 1092, 613, 1203,
        417, 1284, 211, 1333, 0, 1350, -211, 1333, -417, 1284, -613, 1203, -794, 1092, -955, 955,
        -1092, 794, -1203, 613, -1284, 417, -1333, 211, -1350, 0, -1333, -211, -1284, -417, -1203, -613,
        -1092, -794, -955, -955, -794, -1092, -613, -1203, -417, -1284, -211, -1333, 0, -1350, 211, -1333,
        417, -1284, 613, -1203, 794, -1092, 955, -955, 1092, -794, 1203, -613, 1284, -417, 1333, -211,
    };

    private final float density;
    private final ImageView mark;
    private final TextView copy;
    private final Paint rayPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint grainPaint = new Paint();
    private final Matrix grainMatrix = new Matrix();
    private final Path rays = new Path();
    private final float grainScale;
    private float revealed;

    BrandedSplash(Context context, String tagline) {
        super(context);
        density = getResources().getDisplayMetrics().density;
        setWillNotDraw(false);
        setClickable(true);
        setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);

        rayPaint.setColor(RAY);
        Bitmap grain = BitmapFactory.decodeResource(getResources(), R.drawable.splash_grain);
        grainPaint.setShader(new BitmapShader(grain, Shader.TileMode.REPEAT, Shader.TileMode.REPEAT));
        grainPaint.setFilterBitmap(true);
        grainScale = GRAIN_TILE_DP * density / grain.getWidth();

        mark = new ImageView(context);
        mark.setImageResource(R.drawable.splash_wordmark);
        mark.setScaleType(ImageView.ScaleType.FIT_CENTER);
        mark.setAdjustViewBounds(true);
        addView(mark, new LayoutParams(dp(MARK_DP), LayoutParams.WRAP_CONTENT));

        copy = new TextView(context);
        copy.setText(tagline);
        copy.setTextColor(INK);
        copy.setTextSize(TypedValue.COMPLEX_UNIT_DIP, 20);
        Typeface lalezar = ResourcesCompat.getFont(context, R.font.lalezar);
        if (lalezar != null) copy.setTypeface(lalezar);
        copy.setGravity(Gravity.CENTER);
        copy.setSingleLine(true);
        copy.setEllipsize(TextUtils.TruncateAt.END);
        copy.setIncludeFontPadding(false);
        copy.setBackgroundResource(R.drawable.splash_stroke);
        // .stroke is 40px tall (min-h-10) and centers a 1.15 line 6px from the top,
        // 0.3em of padding; Lalezar's tall metrics would otherwise stretch the stroke.
        copy.setPadding(dp(22), 0, dp(22), dp(5));
        copy.setAlpha(0f);
        addView(copy, new LayoutParams(LayoutParams.MATCH_PARENT, dp(COPY_HEIGHT_DP)));

        setRevealed(0f);
    }

    private int dp(float value) {
        return Math.round(value * density);
    }

    @Override
    protected void onMeasure(int widthMeasureSpec, int heightMeasureSpec) {
        super.onMeasure(widthMeasureSpec, heightMeasureSpec);
        int side = dp(COPY_SIDE_DP);
        copy.measure(
            MeasureSpec.makeMeasureSpec(getMeasuredWidth() - side * 2, MeasureSpec.EXACTLY),
            MeasureSpec.makeMeasureSpec(dp(COPY_HEIGHT_DP), MeasureSpec.EXACTLY)
        );
    }

    @Override
    protected void onLayout(boolean changed, int left, int top, int right, int bottom) {
        int width = right - left;
        int centerX = width / 2;
        int centerY = (bottom - top) / 2;

        int markWidth = mark.getMeasuredWidth();
        int markHeight = mark.getMeasuredHeight();
        mark.layout(centerX - markWidth / 2, centerY - markHeight / 2, centerX - markWidth / 2 + markWidth,
            centerY - markHeight / 2 + markHeight);

        int side = dp(COPY_SIDE_DP);
        int copyTop = centerY + dp(COPY_OFFSET_DP);
        copy.layout(side, copyTop, width - side, copyTop + copy.getMeasuredHeight());
    }

    @Override
    protected void onSizeChanged(int w, int h, int oldw, int oldh) {
        super.onSizeChanged(w, h, oldw, oldh);
        // preserveAspectRatio="xMidYMid slice" over an 800 unit square.
        float scale = Math.max(w, h) / 800f;
        rays.reset();
        for (int i = 0; i < RAYS.length; i += 4) {
            rays.moveTo(0, 0);
            rays.lineTo(RAYS[i] * scale, RAYS[i + 1] * scale);
            rays.lineTo(RAYS[i + 2] * scale, RAYS[i + 3] * scale);
            rays.close();
        }
        rays.offset(w / 2f, h / 2f);
    }

    @Override
    protected void onDraw(Canvas canvas) {
        canvas.drawColor(RED);
        if (revealed > 0f) canvas.drawPath(rays, rayPaint);
    }

    @Override
    protected void dispatchDraw(Canvas canvas) {
        super.dispatchDraw(canvas);
        if (revealed <= 0f) return;
        // The web grain is fixed to the screen and sits above the splash, so keep
        // it still while this panel slides away.
        grainMatrix.setScale(grainScale, grainScale);
        grainMatrix.postTranslate(0, -getTranslationY());
        grainPaint.getShader().setLocalMatrix(grainMatrix);
        canvas.drawPaint(grainPaint);
    }

    /** 0 is the system splash frame, 1 is the full poster. */
    private void setRevealed(float progress) {
        revealed = progress;
        int alpha = Math.round(progress * 255);
        rayPaint.setAlpha(alpha);
        grainPaint.setAlpha(alpha);
        float scale = (HOLD_MARK_DP + (MARK_DP - HOLD_MARK_DP) * progress) / MARK_DP;
        mark.setScaleX(scale);
        mark.setScaleY(scale);
        invalidate();
    }

    /** Same beat as the old web handoff: 360ms ease-out, tagline 60ms late over 280ms. */
    void reveal(Runnable done) {
        ValueAnimator grow = ValueAnimator.ofFloat(0f, 1f);
        grow.setDuration(360);
        grow.setInterpolator(new PathInterpolator(0.33f, 1f, 0.68f, 1f));
        grow.addUpdateListener(animation -> setRevealed((float) animation.getAnimatedValue()));
        grow.addListener(new AnimatorListenerAdapter() {
            @Override
            public void onAnimationEnd(Animator animation) {
                done.run();
            }
        });

        copy.setTranslationY(dp(7.2f));
        copy.animate()
            .alpha(1f)
            .translationY(0f)
            .setStartDelay(60)
            .setDuration(280)
            .setInterpolator(new PathInterpolator(0.33f, 1f, 0.68f, 1f))
            .start();
        grow.start();
    }

    /** The shop-shutter exit of the web splash: 320ms up, accelerating. */
    void leave(Runnable done) {
        animate()
            .translationY(-getHeight() * 1.02f)
            .setDuration(320)
            .setInterpolator(new PathInterpolator(0.7f, 0f, 0.8f, 0.4f))
            .setUpdateListener(animation -> invalidate())
            .withEndAction(done)
            .start();
    }
}
