class Item {
    constructor(width, height, depth, isConsumable = false, originalIndex = -1) {
        this.width = width;
        this.height = height;
        this.depth = depth;
        this.x = 0;
        this.y = 0;
        this.z = 0;
        this.rotation = 0;
        this.isConsumable = isConsumable;
        this.originalIndex = originalIndex; // To identify which item it was
        this.volume = width * height * depth;
    }

    getRotations() {
        return [
            { width: this.width, height: this.height, depth: this.depth },
            { width: this.height, height: this.width, depth: this.depth },
            { width: this.width, height: this.depth, depth: this.height },
            { width: this.height, height: this.depth, depth: this.width },
            { width: this.depth, height: this.width, depth: this.height },
            { width: this.depth, height: this.height, depth: this.width },
        ];
    }
}

class Bin {
    constructor(width, height, depth) {
        this.width = width;
        this.height = height;
        this.depth = depth;
        this.items = [];
    }
}

class Packer {
    constructor(bin) {
        this.bin = bin;
        this.items = [];
        this.unpackedItems = [];
    }

    pack() {
        // Sort items by volume (descending) before packing
        this.items.sort((a, b) => b.volume - a.volume);

        this.bin.items = [];
        this.unpackedItems = [];
        const spaces = [new Space(0, 0, 0, this.bin.width, this.bin.height, this.bin.depth)];

        for (const item of this.items) {
            let packed = false;
            for (const rotation of item.getRotations()) {
                for (let i = 0; i < spaces.length; i++) {
                    const space = spaces[i];
                    if (rotation.width <= space.width && rotation.height <= space.height && rotation.depth <= space.depth) {
                        // Place the item
                        item.width = rotation.width;
                        item.height = rotation.height;
                        item.depth = rotation.depth;
                        item.x = space.x;
                        item.y = space.y;
                        item.z = space.z;
                        this.bin.items.push(item);

                        // Remove the used space and create new, non-overlapping spaces
                        spaces.splice(i, 1);
                        const itemW = item.width;
                        const itemH = item.height;
                        const itemD = item.depth;

                        const spaceFront = new Space(
                            space.x,
                            space.y,
                            space.z + itemD,
                            space.width,
                            space.height,
                            space.depth - itemD
                        );
                        const spaceAbove = new Space(
                            space.x,
                            space.y + itemH,
                            space.z,
                            space.width,
                            space.height - itemH,
                            itemD
                        );
                        const spaceRight = new Space(
                            space.x + itemW,
                            space.y,
                            space.z,
                            space.width - itemW,
                            itemH,
                            itemD
                        );

                        if (spaceFront.width > 0 && spaceFront.height > 0 && spaceFront.depth > 0) {
                            spaces.push(spaceFront);
                        }
                        if (spaceAbove.width > 0 && spaceAbove.height > 0 && spaceAbove.depth > 0) {
                            spaces.push(spaceAbove);
                        }
                        if (spaceRight.width > 0 && spaceRight.height > 0 && spaceRight.depth > 0) {
                            spaces.push(spaceRight);
                        }

                        packed = true;
                        break;
                    }
                }
                if (packed) {
                    break;
                }
            }

            if (!packed) {
                // If an item can't be packed, add it to the unpacked list and stop.
                this.unpackedItems.push(item);
                // We can choose to stop here to give a more immediate error for the first item that fails
                // For now, we continue to see how many in total fail.
            }
        }
    }
}

class Space {
    constructor(x, y, z, width, height, depth) {
        this.x = x;
        this.y = y;
        this.z = z;
        this.width = width;
        this.height = height;
        this.depth = depth;
    }
}

class Visualization {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(75, this.container.clientWidth / this.container.clientHeight, 0.1, 1000);
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
    }

    init() {
        this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
        this.renderer.setClearColor(0x000000, 0);
        this.container.appendChild(this.renderer.domElement);

        this.camera.position.set(15, 15, 15);
        this.camera.lookAt(0, 0, 0);

        const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
        this.scene.add(ambientLight);

        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.7);
        directionalLight.position.set(1, 1, 1);
        this.scene.add(directionalLight);

        const directionalLight2 = new THREE.DirectionalLight(0xffffff, 0.5);
        directionalLight2.position.set(-1, -1, -1);
        this.scene.add(directionalLight2);

        const animate = () => {
            requestAnimationFrame(animate);
            this.controls.update();
            this.renderer.render(this.scene, this.camera);
        };

        animate();
    }

    clear() {
        while (this.scene.children.length > 0) {
            this.scene.remove(this.scene.children[0]);
        }
    }

    drawBin(bin) {
        const geometry = new THREE.BoxGeometry(bin.width, bin.height, bin.depth);
        const material = new THREE.MeshBasicMaterial({ color: 0x444444, wireframe: true, transparent: true, opacity: 0.3 });
        const cube = new THREE.Mesh(geometry, material);
        this.scene.add(cube);
    }

    drawItems(items, bin) {
        const blueColor = 0x1f77b4; // A nice shade of blue
        const yellowColor = 0xffff00; // Yellow for consumables

        for (const item of items) {
            const geometry = new THREE.BoxGeometry(item.width, item.height, item.depth);
            const color = item.isConsumable ? yellowColor : blueColor;
            
            // 1. Create the colored cube
            const material = new THREE.MeshBasicMaterial({ color: color });
            const cube = new THREE.Mesh(geometry, material);
            cube.position.set(
                item.x - bin.width / 2 + item.width / 2,
                item.y - bin.height / 2 + item.height / 2,
                item.z - bin.depth / 2 + item.depth / 2
            );
            this.scene.add(cube);

            // 2. Create the black edges
            const edges = new THREE.EdgesGeometry(geometry);
            const lineMaterial = new THREE.LineBasicMaterial({ color: 0x000000 });
            const line = new THREE.LineSegments(edges, lineMaterial);
            line.position.copy(cube.position); // Match the position of the cube
            this.scene.add(line);
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const visualization = new Visualization('visualization');
    visualization.init();

    function showToast(message, type = 'success') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.classList.add('toast', type);
        toast.textContent = message;

        container.appendChild(toast);

        // Trigger the animation
        setTimeout(() => {
            toast.classList.add('show');
        }, 100);

        // Remove the toast after 3 seconds
        setTimeout(() => {
            toast.classList.remove('show');
            // Remove the element from DOM after transition ends
            toast.addEventListener('transitionend', () => {
                toast.remove();
            });
        }, 3000);
    }

    const packButton = document.getElementById('pack-button');
    packButton.addEventListener('click', () => {
        const boxLength = parseFloat(document.getElementById('box-length').value);
        const boxWidth = parseFloat(document.getElementById('box-width').value);
        const boxHeight = parseFloat(document.getElementById('box-height').value);

        const bin = new Bin(boxLength, boxWidth, boxHeight);
        const packer = new Packer(bin);
        const errors = [];
        let totalItemsVolume = 0;
        let allItems = [];

        // Process regular items
        const itemElements = document.querySelectorAll('#items .item');
        itemElements.forEach((itemElement, index) => {
            const length = parseFloat(itemElement.querySelector('.item-length').value);
            const width = parseFloat(itemElement.querySelector('.item-width').value);
            const height = parseFloat(itemElement.querySelector('.item-height').value);
            const quantity = parseInt(itemElement.querySelector('.item-quantity').value);

            totalItemsVolume += length * width * height * quantity;

            const tempItem = new Item(length, width, height);
            const canFit = tempItem.getRotations().some(r => 
                r.width <= bin.width && r.height <= bin.height && r.depth <= bin.depth
            );

            if (!canFit) {
                errors.push(`商品 #${index + 1} (尺寸: ${length}x${width}x${height}) 无法放入箱子.`);
            }

            for (let i = 0; i < quantity; i++) {
                allItems.push(new Item(length, width, height, false, index + 1));
            }
        });

        // Process consumables
        const consumableElements = document.querySelectorAll('#consumables .item');
        consumableElements.forEach((itemElement, index) => {
            const length = parseFloat(itemElement.querySelector('.item-length').value);
            const width = parseFloat(itemElement.querySelector('.item-width').value);
            const height = parseFloat(itemElement.querySelector('.item-height').value);
            const quantity = parseInt(itemElement.querySelector('.item-quantity').value);

            totalItemsVolume += length * width * height * quantity;

            const tempItem = new Item(length, width, height);
            const canFit = tempItem.getRotations().some(r => 
                r.width <= bin.width && r.height <= bin.height && r.depth <= bin.depth
            );

            if (!canFit) {
                errors.push(`耗材 #${index + 1} (尺寸: ${length}x${width}x${height}) 无法放入箱子.`);
            }

            for (let i = 0; i < quantity; i++) {
                allItems.push(new Item(length, width, height, true, index + 1));
            }
        });

        // Volume check
        const binVolume = bin.width * bin.height * bin.depth;
        if (totalItemsVolume > binVolume) {
            showToast('错误: 商品和耗材的总体积超出箱子总容积！', 'error');
            return;
        }

        if (errors.length > 0) {
            showToast(errors.join('\n'), 'error');
            return;
        }

        packer.items = allItems;
        packer.pack();

        visualization.clear();
        visualization.drawBin(bin);
        visualization.drawItems(bin.items, bin);

        if (packer.unpackedItems.length > 0) {
            const firstUnpacked = packer.unpackedItems[0];
            const itemType = firstUnpacked.isConsumable ? '耗材' : '商品';
            const itemIdentifier = `#${firstUnpacked.originalIndex}`;
            showToast(`装箱失败: ${itemType} ${itemIdentifier} (尺寸: ${firstUnpacked.width}x${firstUnpacked.height}x${firstUnpacked.depth}) 因空间不足无法放入。`, 'error');
        } else {
            showToast('装箱成功！所有物品均已放入。', 'success');
        }
    });

    const addItemButton = document.getElementById('add-item');
    addItemButton.addEventListener('click', () => {
        const itemsContainer = document.getElementById('items');
        const newItem = document.createElement('div');
        newItem.classList.add('item');
        newItem.innerHTML = `
            <label>长:</label>
            <input type="number" class="item-length" value="2">
            <label>宽:</label>
            <input type="number" class="item-width" value="2">
            <label>高:</label>
            <input type="number" class="item-height" value="2">
            <label>数量:</label>
            <input type="number" class="item-quantity" value="5">
            <div class="item-actions">
                <button class="remove-item">移除</button>
            </div>
        `;
        itemsContainer.appendChild(newItem);
    });

    const addConsumableButton = document.getElementById('add-consumable');
    addConsumableButton.addEventListener('click', () => {
        const consumablesContainer = document.getElementById('consumables');
        const newItem = document.createElement('div');
        newItem.classList.add('item');
        newItem.innerHTML = `
            <label>长:</label>
            <input type="number" class="item-length" value="1">
            <label>宽:</label>
            <input type="number" class="item-width" value="1">
            <label>高:</label>
            <input type="number" class="item-height" value="1">
            <label>数量:</label>
            <input type="number" class="item-quantity" value="10">
            <div class="item-actions">
                <button class="remove-item">移除</button>
            </div>
        `;
        consumablesContainer.appendChild(newItem);
    });

    const controlsContainer = document.querySelector('.controls');
    controlsContainer.addEventListener('click', (event) => {
        if (event.target.classList.contains('remove-item')) {
            event.target.closest('.item').remove();
        }
    });

    const clearButton = document.getElementById('clear-button');
    clearButton.addEventListener('click', () => {
        document.getElementById('box-length').value = 10;
        document.getElementById('box-width').value = 10;
        document.getElementById('box-height').value = 10;

        // Clear items
        const itemElements = document.querySelectorAll('#items .item');
        itemElements.forEach((itemElement, index) => {
            if (index > 0) {
                itemElement.remove();
            }
        });
        const firstItem = document.querySelector('#items .item');
        if (firstItem) {
            firstItem.querySelector('.item-length').value = 2;
            firstItem.querySelector('.item-width').value = 2;
            firstItem.querySelector('.item-height').value = 2;
            firstItem.querySelector('.item-quantity').value = 5;
        }

        // Clear consumables
        const consumableElements = document.querySelectorAll('#consumables .item');
        consumableElements.forEach((itemElement, index) => {
            if (index > 0) {
                itemElement.remove();
            }
        });
        const firstConsumable = document.querySelector('#consumables .item');
        if (firstConsumable) {
            firstConsumable.querySelector('.item-length').value = 1;
            firstConsumable.querySelector('.item-width').value = 1;
            firstConsumable.querySelector('.item-height').value = 1;
            firstConsumable.querySelector('.item-quantity').value = 10;
        }

        visualization.clear();
    });
});


