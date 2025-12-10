from PIL import Image, ImageDraw, ImageFont
import math

# Configuration
WIDTH = 800
HEIGHT = 400
FRAMES = 60
BACKGROUND_COLOR = (135, 206, 235)  # Sky blue

def draw_cloud(draw, x, y, size=1.0):
    """Draw a simple cloud"""
    base_size = 30 * size
    cloud_parts = [
        (x, y, x + base_size, y + base_size * 0.6),
        (x + base_size * 0.5, y - base_size * 0.3, x + base_size * 1.5, y + base_size * 0.3),
        (x + base_size, y, x + base_size * 2, y + base_size * 0.6),
    ]
    for part in cloud_parts:
        draw.ellipse(part, fill=(255, 255, 255, 200))

def draw_mountain(draw, x, y, width, height, base_color, add_snow=False):
    """Draw a realistic mountain with shading and optional snow cap"""
    import random
    random.seed(x)  # Consistent randomness per mountain

    peak_x = x + width // 2 + random.randint(-width//8, width//8)

    # Create jagged mountain shape with multiple points
    num_points = 8
    left_points = []
    for i in range(num_points):
        px = x + (peak_x - x) * i / num_points
        py = y - height * i / num_points + random.randint(-10, 10)
        left_points.append((px, py))

    right_points = []
    for i in range(num_points):
        px = peak_x + (x + width - peak_x) * i / num_points
        py = y - height * (num_points - i) / num_points + random.randint(-10, 10)
        right_points.append((px, py))

    # Main mountain shape
    mountain_points = [(x, y)] + left_points + [(peak_x, y - height)] + right_points + [(x + width, y)]
    draw.polygon(mountain_points, fill=base_color)

    # Add shading on right side
    shade_color = tuple(max(0, c - 30) for c in base_color)
    shade_points = [(peak_x, y - height)] + right_points + [(x + width, y), (peak_x, y)]
    draw.polygon(shade_points, fill=shade_color)

    # Add snow cap if requested
    if add_snow:
        snow_height = height // 4
        snow_points = [(peak_x, y - height)]
        for i in range(2):
            px = peak_x - width // 8 + i * width // 4
            py = y - height + snow_height + random.randint(-5, 5)
            snow_points.append((px, py))
        draw.polygon(snow_points, fill=(255, 255, 255))

    # Add texture lines
    for i in range(5):
        line_y = y - height * (0.2 + i * 0.15)
        line_start_x = x + width * 0.1
        line_end_x = x + width * 0.9
        draw.line([(line_start_x, line_y), (line_end_x, line_y)],
                 fill=tuple(max(0, c - 20) for c in base_color), width=1)

def draw_character(draw, x, y, age_stage, size=1.0, show_age=True):
    """Draw a character at different life stages
    age_stage: 0=child, 1=teen, 2=young adult, 3=professional
    """
    # Base sizes
    head_size = int(20 * size)

    # Adjust size based on age stage
    stage_multiplier = 0.6 + (age_stage * 0.15)
    head_size = int(head_size * stage_multiplier)
    body_height = int(head_size * 1.5)
    body_width = int(head_size * 0.8)

    # Ages for each stage
    ages = ["6 years", "16 years", "22 years", "30 years"]

    # Colors based on stage
    skin_tone = (255, 220, 177)

    # Clothing colors change with age
    clothing_colors = [
        (100, 149, 237),  # Cornflower blue (child)
        (60, 179, 113),   # Medium sea green (teen)
        (70, 130, 180),   # Steel blue (young adult)
        (47, 79, 79)      # Dark slate gray (professional)
    ]
    clothing_color = clothing_colors[age_stage]

    # Head
    head_y = y - body_height - head_size
    draw.ellipse([x - head_size//2, head_y, x + head_size//2, head_y + head_size],
                 fill=skin_tone, outline=(139, 90, 43), width=2)

    # Body
    body_top = y - body_height
    body_points = [
        (x - body_width//2, body_top),
        (x + body_width//2, body_top),
        (x + body_width//2, y),
        (x - body_width//2, y)
    ]
    draw.polygon(body_points, fill=clothing_color, outline=(0, 0, 0), width=2)

    # Arms
    arm_y = body_top + body_height // 3
    draw.line([x - body_width//2, arm_y, x - body_width//2 - head_size//2, arm_y + head_size//2],
              fill=skin_tone, width=max(3, head_size//5))
    draw.line([x + body_width//2, arm_y, x + body_width//2 + head_size//2, arm_y + head_size//2],
              fill=skin_tone, width=max(3, head_size//5))

    # Legs
    leg_width = max(3, head_size//5)
    draw.line([x - body_width//4, y, x - body_width//4, y + body_height//2],
              fill=(50, 50, 100), width=leg_width)
    draw.line([x + body_width//4, y, x + body_width//4, y + body_height//2],
              fill=(50, 50, 100), width=leg_width)

    # Simple face features
    eye_y = head_y + head_size // 3
    eye_offset = head_size // 4
    # Eyes
    draw.ellipse([x - eye_offset - 2, eye_y - 2, x - eye_offset + 2, eye_y + 2], fill=(0, 0, 0))
    draw.ellipse([x + eye_offset - 2, eye_y - 2, x + eye_offset + 2, eye_y + 2], fill=(0, 0, 0))

    # Smile
    smile_y = head_y + head_size // 1.7
    draw.arc([x - head_size//3, smile_y - 5, x + head_size//3, smile_y + 5],
             0, 180, fill=(0, 0, 0), width=2)

    # Add accessories based on age stage
    if age_stage == 0:  # Child - backpack
        draw.rectangle([x + body_width//2 - 5, body_top + 5,
                       x + body_width//2 + 5, body_top + 15],
                      fill=(200, 50, 50), outline=(0, 0, 0))
    elif age_stage == 1:  # Teen - book
        draw.rectangle([x + body_width//2 + 5, arm_y,
                       x + body_width//2 + 15, arm_y + 10],
                      fill=(139, 69, 19), outline=(0, 0, 0))
    elif age_stage == 2:  # Young adult - graduation cap
        cap_y = head_y - 5
        draw.rectangle([x - head_size//2, cap_y - 8, x + head_size//2, cap_y - 3],
                      fill=(0, 0, 0))
        draw.rectangle([x - head_size//3, cap_y - 3, x + head_size//3, cap_y],
                      fill=(0, 0, 0))
    elif age_stage == 3:  # Professional - briefcase
        draw.rectangle([x + body_width//2 + 5, arm_y + 5,
                       x + body_width//2 + 20, arm_y + 15],
                      fill=(101, 67, 33), outline=(0, 0, 0), width=2)

    # Add age label above character
    if show_age and age_stage < len(ages):
        try:
            font = ImageFont.truetype("arial.ttf", 14)
        except:
            font = ImageFont.load_default()

        age_text = ages[age_stage]
        bbox = draw.textbbox((0, 0), age_text, font=font)
        text_width = bbox[2] - bbox[0]
        text_x = x - text_width // 2
        text_y = head_y - 20

        # Draw text with shadow for readability
        draw.text((text_x + 1, text_y + 1), age_text, fill=(0, 0, 0), font=font)
        draw.text((text_x, text_y), age_text, fill=(255, 255, 255), font=font)

def draw_educational_symbol(draw, x, y, symbol_type):
    """Draw educational symbols"""
    if symbol_type == "book":
        # Book
        draw.rectangle([x, y, x + 30, y + 40], fill=(139, 69, 19), outline=(0, 0, 0), width=2)
        draw.rectangle([x + 5, y + 5, x + 25, y + 35], fill=(210, 180, 140))
        draw.line([x + 15, y, x + 15, y + 40], fill=(0, 0, 0), width=2)
    elif symbol_type == "apple":
        # Apple (for education)
        draw.ellipse([x, y + 5, x + 30, y + 35], fill=(220, 20, 60), outline=(139, 0, 0), width=2)
        draw.ellipse([x + 10, y, x + 15, y + 8], fill=(34, 139, 34))
    elif symbol_type == "pencil":
        # Pencil
        draw.polygon([(x, y + 30), (x + 5, y + 30), (x + 2.5, y)], fill=(255, 215, 0))
        draw.rectangle([x, y + 30, x + 5, y + 50], fill=(255, 140, 0), outline=(0, 0, 0))
        draw.rectangle([x, y + 50, x + 5, y + 55], fill=(255, 192, 203))
    elif symbol_type == "trophy":
        # Trophy
        draw.ellipse([x + 5, y, x + 25, y + 15], fill=(255, 215, 0), outline=(184, 134, 11), width=2)
        draw.rectangle([x + 10, y + 15, x + 20, y + 30], fill=(255, 215, 0), outline=(184, 134, 11), width=2)
        draw.rectangle([x + 5, y + 30, x + 25, y + 35], fill=(139, 69, 19), outline=(0, 0, 0), width=2)

def draw_house(draw, x, y, width=80, height=60):
    """Draw a simple house"""
    # House body
    house_color = (205, 133, 63)  # Peru/tan color
    draw.rectangle([x, y - height, x + width, y], fill=house_color, outline=(0, 0, 0), width=2)

    # Roof
    roof_color = (139, 69, 19)  # Saddle brown
    roof_points = [
        (x - 10, y - height),
        (x + width // 2, y - height - 30),
        (x + width + 10, y - height)
    ]
    draw.polygon(roof_points, fill=roof_color, outline=(0, 0, 0), width=2)

    # Door
    door_x = x + width // 2 - 10
    draw.rectangle([door_x, y - 25, door_x + 20, y], fill=(101, 67, 33), outline=(0, 0, 0), width=2)

    # Windows
    window_size = 12
    window_y = y - height + 15
    # Left window
    draw.rectangle([x + 10, window_y, x + 10 + window_size, window_y + window_size],
                  fill=(135, 206, 235), outline=(0, 0, 0), width=2)
    # Right window
    draw.rectangle([x + width - 10 - window_size, window_y,
                   x + width - 10, window_y + window_size],
                  fill=(135, 206, 235), outline=(0, 0, 0), width=2)

    # Window panes
    draw.line([x + 10 + window_size//2, window_y, x + 10 + window_size//2, window_y + window_size],
             fill=(0, 0, 0), width=1)
    draw.line([x + 10, window_y + window_size//2, x + 10 + window_size, window_y + window_size//2],
             fill=(0, 0, 0), width=1)
    draw.line([x + width - 10 - window_size//2, window_y,
              x + width - 10 - window_size//2, window_y + window_size],
             fill=(0, 0, 0), width=1)
    draw.line([x + width - 10 - window_size, window_y + window_size//2,
              x + width - 10, window_y + window_size//2],
             fill=(0, 0, 0), width=1)

def draw_family(draw, x, y):
    """Draw a family scene with adult and two children, plus house"""
    # Draw house first (in background)
    draw_house(draw, x + 60, y, width=80, height=60)

    # Draw adult (parent) - using stage 3 character
    draw_character(draw, x - 20, y, 3, size=1.0, show_age=False)

    # Draw two children next to the adult
    # Child 1 (smaller, to the right of adult)
    draw_character(draw, x + 15, y, 0, size=0.8, show_age=False)

    # Child 2 (slightly bigger, to the right of first child)
    draw_character(draw, x + 40, y, 0, size=0.9, show_age=False)

    # Add age label above the family scene
    try:
        font = ImageFont.truetype("arial.ttf", 14)
    except:
        font = ImageFont.load_default()

    age_text = "40 years"
    bbox = draw.textbbox((0, 0), age_text, font=font)
    text_width = bbox[2] - bbox[0]
    text_x = x + 20 - text_width // 2
    text_y = y - 100

    # Draw text with shadow for readability
    draw.text((text_x + 1, text_y + 1), age_text, fill=(0, 0, 0), font=font)
    draw.text((text_x, text_y), age_text, fill=(255, 255, 255), font=font)


def create_frame(frame_num, total_frames):
    """Create a single frame of the animation"""
    img = Image.new('RGB', (WIDTH, HEIGHT), BACKGROUND_COLOR)
    draw = ImageDraw.Draw(img, 'RGBA')

    # Calculate scroll offsets for parallax (reversed for right-to-left movement)
    progress = frame_num / total_frames

    # Ground layer (different from sky)
    ground_y = HEIGHT - 150
    ground_color = (34, 139, 34)  # Forest green
    draw.rectangle([0, ground_y, WIDTH, HEIGHT], fill=ground_color)

    # Background layer (slowest) - clouds and mountains
    bg_offset = int(progress * -200)  # Negative for right-to-left

    # Draw mountains (background) with more realistic appearance
    draw_mountain(draw, -100 + bg_offset, ground_y, 200, 120, (70, 80, 90), add_snow=True)
    draw_mountain(draw, 150 + bg_offset, ground_y, 250, 150, (90, 100, 110), add_snow=True)
    draw_mountain(draw, 500 + bg_offset, ground_y, 200, 100, (75, 85, 95), add_snow=True)
    draw_mountain(draw, 750 + bg_offset, ground_y, 180, 130, (85, 95, 105), add_snow=True)

    # Draw clouds
    cloud_positions = [
        (100 + bg_offset, 50, 1.2),
        (400 + bg_offset, 80, 0.8),
        (700 + bg_offset, 60, 1.0),
        (950 + bg_offset, 70, 0.9),
    ]
    for cx, cy, size in cloud_positions:
        if -100 < cx < WIDTH + 100:
            draw_cloud(draw, cx, cy, size)

    # Midground layer (medium speed) - educational symbols
    mg_offset = int(progress * -400)  # Negative for right-to-left

    # Educational symbols
    symbols = [
        (150 + mg_offset, ground_y - 60, "book"),
        (350 + mg_offset, ground_y - 70, "apple"),
        (550 + mg_offset, ground_y - 65, "pencil"),
        (750 + mg_offset, ground_y - 60, "trophy"),
    ]
    for sx, sy, stype in symbols:
        if 0 < sx < WIDTH:
            draw_educational_symbol(draw, sx, sy, stype)

    # Foreground layer (fastest) - character progression
    fg_offset = int(progress * -600)  # Negative for right-to-left

    # Character positions and stages (reversed order for right-to-left)
    # Stage 4 is a family scene, handled separately
    characters = [
        (1000 + fg_offset, ground_y, 4),  # Family with house (starts right)
        (800 + fg_offset, ground_y, 3),   # Professional
        (600 + fg_offset, ground_y, 2),   # Young adult
        (400 + fg_offset, ground_y, 1),   # Teen
        (200 + fg_offset, ground_y, 0),   # Child (ends left)
    ]

    for cx, cy, stage in characters:
        if -100 < cx < WIDTH + 150:
            if stage == 4:
                # Draw family scene instead of single character
                draw_family(draw, cx, cy)
            else:
                draw_character(draw, cx, cy, stage)

    return img

def generate_gif():
    """Generate the animated GIF"""
    print("Generating frames...")
    frames = []

    for i in range(FRAMES):
        print(f"  Frame {i+1}/{FRAMES}")
        frame = create_frame(i, FRAMES)
        frames.append(frame)

    print("Saving animated GIF...")
    frames[0].save(
        'student_lifepath.gif',
        save_all=True,
        append_images=frames[1:],
        duration=100,  # 100ms per frame
        loop=0
    )
    print("Done! Created: student_lifepath.gif")

if __name__ == "__main__":
    generate_gif()
