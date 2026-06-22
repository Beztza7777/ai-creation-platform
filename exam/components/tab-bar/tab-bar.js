// components/tab-bar/tab-bar.js
Component({
    properties: {
        tabs: {
            type: Array,
            value: []
        },
        activeIndex: {
            type: Number,
            value: 0
        }
    },
    methods: {
        onTabTap(e) {
            const index = parseInt(e.currentTarget.dataset.index);
            if (index !== this.data.activeIndex) {
                this.triggerEvent('change', { index });
            }
        }
    }
});
