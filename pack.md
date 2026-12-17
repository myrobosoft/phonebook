cd ~/Desktop/phonebook/
python3 pack_final.py phonebook/src.txt
ls -lh phonebook/_src.txt


cd ~/Desktop/RobOS32
python3 pack.py phonebook/full.txt
ls -lh phonebook/full.txt

python3 unpack.py phonebook/src.txt /tmp/phonebook/check

cd ~/Desktop/phonebook/ && \
python3 pack_final.py phonebook/src.txt && \
echo "---" && \
wc -l phonebook/_src.txt && \
du -h phonebook/_src.txt

cd ~/Desktop/phonebook/ && \
python3 pack_final.py phonebook/phonebook_src.txt && \
echo "---" && wc -l phonebook/phonebook_src.txt &&\
 du -h phonebook/phonebook_src.txt
