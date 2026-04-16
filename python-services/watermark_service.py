# watermark_service.py - Flask service for adding watermarks
from flask import Flask, request, jsonify
from flask_cors import CORS
from PIL import Image, ImageDraw, ImageFont
import pandas as pd
import os
from datetime import datetime
import hashlib

app = Flask(__name__)
CORS(app)

UPLOAD_FOLDER = './uploads'
WATERMARKED_FOLDER = './watermarked'

# Create folders if they don't exist
os.makedirs(WATERMARKED_FOLDER, exist_ok=True)

def add_watermark_to_image(input_path, output_path, watermark_text):
    """Add watermark to image files"""
    try:
        img = Image.open(input_path)
        
        # Convert to RGB if necessary
        if img.mode != 'RGB':
            img = img.convert('RGB')
        
        # Create drawing context
        draw = ImageDraw.Draw(img)
        
        # Try to load a font, fallback to default if not available
        try:
            font = ImageFont.truetype("arial.ttf", 36)
        except:
            font = ImageFont.load_default()
        
        # Get image dimensions
        width, height = img.size
        
        # Calculate text position (bottom right)
        bbox = draw.textbbox((0, 0), watermark_text, font=font)
        text_width = bbox[2] - bbox[0]
        text_height = bbox[3] - bbox[1]
        
        x = width - text_width - 20
        y = height - text_height - 20
        
        # Add semi-transparent background
        draw.rectangle(
            [x-10, y-10, x+text_width+10, y+text_height+10],
            fill=(255, 255, 255, 180)
        )
        
        # Add watermark text
        draw.text((x, y), watermark_text, fill=(255, 0, 0), font=font)
        
        # Save watermarked image
        img.save(output_path, quality=95)
        return True
        
    except Exception as e:
        print(f"Error watermarking image: {e}")
        return False

def add_watermark_to_excel(input_path, output_path, watermark_text):
    """Add watermark to Excel files by adding a sheet with watermark info"""
    try:
        # Read all sheets
        excel_file = pd.ExcelFile(input_path)
        
        with pd.ExcelWriter(output_path, engine='openpyxl') as writer:
            # Copy all existing sheets
            for sheet_name in excel_file.sheet_names:
                df = pd.read_excel(excel_file, sheet_name=sheet_name)
                df.to_excel(writer, sheet_name=sheet_name, index=False)
            
            # Add watermark info sheet
            watermark_df = pd.DataFrame({
                'Watermark Info': [
                    'CONFIDENTIAL DOCUMENT',
                    f'Downloaded by: {watermark_text}',
                    f'Date: {datetime.now().strftime("%Y-%m-%d %H:%M:%S")}',
                    'WARNING: Unauthorized distribution is prohibited'
                ]
            })
            watermark_df.to_excel(writer, sheet_name='Watermark', index=False)
        
        return True
        
    except Exception as e:
        print(f"Error watermarking Excel: {e}")
        return False

def add_watermark_to_pdf(input_path, output_path, watermark_text):
    """Add watermark to PDF files"""
    try:
        from PyPDF2 import PdfReader, PdfWriter
        from reportlab.pdfgen import canvas
        from reportlab.lib.pagesizes import letter
        import io
        
        # Create watermark
        packet = io.BytesIO()
        can = canvas.Canvas(packet, pagesize=letter)
        can.setFont("Helvetica", 12)
        can.setFillColorRGB(1, 0, 0, alpha=0.3)
        
        # Add watermark text at multiple positions
        can.drawString(100, 750, watermark_text)
        can.drawString(100, 50, f"Downloaded: {datetime.now().strftime('%Y-%m-%d %H:%M')}")
        can.save()
        
        packet.seek(0)
        watermark_pdf = PdfReader(packet)
        
        # Read original PDF
        reader = PdfReader(input_path)
        writer = PdfWriter()
        
        # Add watermark to each page
        for page in reader.pages:
            page.merge_page(watermark_pdf.pages[0])
            writer.add_page(page)
        
        # Save watermarked PDF
        with open(output_path, 'wb') as output_file:
            writer.write(output_file)
        
        return True
        
    except Exception as e:
        print(f"Error watermarking PDF: {e}")
        return False

def add_watermark_to_text(input_path, output_path, watermark_text):
    """Add watermark to text files"""
    try:
        with open(input_path, 'r', encoding='utf-8') as f:
            content = f.read()
        
        watermark_header = f"""
{'='*70}
CONFIDENTIAL DOCUMENT
Downloaded by: {watermark_text}
Date: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}
WARNING: Unauthorized distribution is prohibited
{'='*70}

"""
        
        with open(output_path, 'w', encoding='utf-8') as f:
            f.write(watermark_header + content)
        
        return True
        
    except Exception as e:
        print(f"Error watermarking text: {e}")
        return False

@app.route('/watermark', methods=['POST'])
def add_watermark():
    """Main endpoint to add watermark to files"""
    try:
        data = request.json
        file_name = data.get('fileName')
        user_email = data.get('userEmail')
        timestamp = data.get('timestamp')
        
        if not all([file_name, user_email]):
            return jsonify({'error': 'Missing required parameters'}), 400
        
        # Create watermark text
        watermark_text = f"{user_email} | {datetime.now().strftime('%Y-%m-%d %H:%M')}"
        
        # Generate unique ID for watermarked file
        unique_id = hashlib.md5(f"{file_name}{user_email}{timestamp}".encode()).hexdigest()[:8]
        
        # Find original file
        input_path = None
        for root, dirs, files in os.walk(UPLOAD_FOLDER):
            for file in files:
                if file_name in file:
                    input_path = os.path.join(root, file)
                    break
        
        if not input_path or not os.path.exists(input_path):
            return jsonify({'error': 'File not found'}), 404
        
        # Determine file type and output path
        file_extension = os.path.splitext(file_name)[1].lower()
        output_filename = f"{unique_id}_{file_name}"
        output_path = os.path.join(WATERMARKED_FOLDER, output_filename)
        
        # Apply appropriate watermarking based on file type
        success = False
        
        if file_extension in ['.jpg', '.jpeg', '.png', '.bmp', '.gif']:
            success = add_watermark_to_image(input_path, output_path, watermark_text)
        
        elif file_extension in ['.xlsx', '.xls']:
            success = add_watermark_to_excel(input_path, output_path, watermark_text)
        
        elif file_extension == '.pdf':
            success = add_watermark_to_pdf(input_path, output_path, watermark_text)
        
        elif file_extension in ['.txt', '.csv', '.log']:
            success = add_watermark_to_text(input_path, output_path, watermark_text)
        
        else:
            # For unsupported types, just copy with metadata file
            import shutil
            shutil.copy2(input_path, output_path)
            
            # Create metadata file
            metadata_path = output_path + '.metadata.txt'
            with open(metadata_path, 'w') as f:
                f.write(f"WATERMARK INFO\n")
                f.write(f"Downloaded by: {user_email}\n")
                f.write(f"Date: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")
            
            success = True
        
        if success:
            return jsonify({
                'success': True,
                'watermarkedPath': output_path,
                'watermarkText': watermark_text
            })
        else:
            return jsonify({'error': 'Failed to add watermark'}), 500
            
    except Exception as e:
        print(f"Watermarking error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({'status': 'healthy', 'service': 'watermark-service'})

if __name__ == '__main__':
    print("Starting Watermark Service on port 5001...")
    app.run(host='0.0.0.0', port=5001, debug=True)